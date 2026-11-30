import Phaser from "phaser";
import type {
  BubbleColor,
  BubbleKind,
  GameEngineCallbacks,
  GameEngineConfig,
  TargetOutcome,
} from "@/lib/engine/types";
import { asset } from "@/lib/assets/paths";
import { firstBubbleHitOnPath, traceAim } from "@/lib/engine/aimPhysics";
import { GRID_COLS, GRID_ROWS } from "@/lib/engine/gridFit.mjs";

const COLORS: BubbleColor[] = ["red", "green", "blue", "yellow", "purple", "orange"];

const ROWS = GRID_ROWS;
const COLS = GRID_COLS;

/** Frações medidas na arte da arena (moldura, céu jogável e anéis do lançador). */
const ARENA = {
  playLeft: 0.085,
  playRight: 0.915,
  playTop: 0.15,
  playBottom: 0.7,
  shooterX: 0.5,
  shooterY: 0.842,
  nextX: 0.78,
  nextY: 0.855,
  mascotX: 0.2,
};

const TEXTURE: Record<BubbleKind, string> = {
  red: "bubble-red",
  green: "bubble-green",
  blue: "bubble-blue",
  yellow: "bubble-yellow",
  purple: "bubble-purple",
  orange: "bubble-orange",
  bomb: "bubble-bomb",
  stone: "bubble-stone",
};

interface GridCell {
  kind: BubbleKind;
  sprite: Phaser.GameObjects.Image;
}

export class GameScene extends Phaser.Scene {
  private config!: GameEngineConfig;
  private callbacks!: GameEngineCallbacks;

  private grid: (GridCell | null)[][] = [];
  private shooterX = 0;
  private shooterY = 0;
  private aimAngle = -Math.PI / 2;
  private nextKind: BubbleKind = "green";
  private currentKind: BubbleKind = "blue";
  private ghostLine?: Phaser.GameObjects.Graphics;
  private currentBubble?: Phaser.GameObjects.Image;
  private nextBubble?: Phaser.GameObjects.Image;
  private nextLabel?: Phaser.GameObjects.Text;
  private canShoot = true;
  private shotResolved = false;
  private isDragging = false;
  private dangerLineY = 0;
  private popEmitter?: Phaser.GameObjects.Particles.ParticleEmitter;
  private bombFlash?: Phaser.GameObjects.Particles.ParticleEmitter;
  private companion?: Phaser.GameObjects.Image;
  private companionBaseY = 0;
  private playLeft = 0;
  private playRight = 0;
  private playTop = 0;
  private playBottom = 0;
  private nextX = 0;
  private nextY = 0;
  private bubbleRadius = 16;

  constructor() {
    super({ key: "GameScene" });
  }

  init(data: { config: GameEngineConfig; callbacks: GameEngineCallbacks }) {
    this.config = data.config;
    this.callbacks = data.callbacks;
  }

  preload() {
    if (!this.textures.exists("arena-bg")) {
      this.load.image("arena-bg", asset.backgrounds.forestArena);
      (Object.values(TEXTURE) as string[]).forEach((key) => {
        const file = key.replace("bubble-", "");
        this.load.image(key, `/assets/game/bubble-${file}.png`);
      });
    }
    if (!this.textures.exists("companion")) {
      this.load.image("companion", asset.character.mascot);
    }
  }

  create() {
    const { width, height } = this.config;
    this.add.rectangle(width / 2, height / 2, width, height, 0x140828).setDepth(-1);
    this.layoutArena();

    const gridW = this.playRight - this.playLeft;
    const gridH = this.playBottom - this.playTop;
    const byWidth = Math.floor(gridW / (COLS * 2));
    const byHeight = Math.floor(gridH / (ROWS * 1.75));
    this.bubbleRadius = Math.max(10, Math.min(byWidth, byHeight));
    const gridBottom =
      this.playTop + this.bubbleRadius + (ROWS - 1) * this.bubbleRadius * 1.75 + this.bubbleRadius;
    this.dangerLineY = Math.min(this.shooterY - 56, gridBottom + (this.shooterY - gridBottom) * 0.45);

    this.popEmitter = this.add.particles(0, 0, "bubble-green", {
      lifespan: 420,
      speed: { min: 80, max: 220 },
      scale: { start: 0.45, end: 0 },
      alpha: { start: 0.95, end: 0 },
      emitting: false,
      blendMode: "ADD",
    });
    this.popEmitter.setDepth(20);

    this.bombFlash = this.add.particles(0, 0, "bubble-yellow", {
      lifespan: 500,
      speed: { min: 100, max: 280 },
      scale: { start: 0.6, end: 0 },
      tint: 0xffaa44,
      emitting: false,
      blendMode: "ADD",
    });
    this.bombFlash.setDepth(21);

    this.buildGrid();
    if (this.config.trainingMode) {
      this.placeSpecial(2, 3, "bomb");
      this.placeSpecial(2, 8, "stone");
    }
    this.seedOutcomeLayout(this.config.targetOutcome);

    this.currentKind = this.randomColor();
    this.nextKind = this.randomColor();
    this.drawShooter();
    this.spawnCompanion();
    this.ghostLine = this.add.graphics().setDepth(15);
    this.drawDangerLine();

    this.input.on("pointerdown", () => {
      this.isDragging = true;
    });

    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (!this.isDragging) return;
      const dx = p.x - this.shooterX;
      const dy = this.shooterY - p.y;
      let angle = Math.atan2(dy, dx);
      angle = Phaser.Math.Clamp(angle, -Math.PI + 0.22, -0.22);
      this.aimAngle = angle;
      this.drawAimPreview();
    });

    this.input.on("pointerup", () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (!this.canShoot || this.shotResolved) return;
      this.fireShot();
    });

    this.drawAimPreview();
    this.time.delayedCall(180, () => this.publishAnchors());
    this.scale.on("resize", () => this.publishAnchors());
  }

  /** Encaixa a arte sem esticar e posiciona a grade dentro da moldura. */
  private layoutArena() {
    const { width, height } = this.config;
    const source = this.textures.get("arena-bg").getSourceImage() as { width: number; height: number };
    const scale = Math.min(width / source.width, height / source.height);
    const dispW = source.width * scale;
    const dispH = source.height * scale;
    const left = (width - dispW) / 2;
    const top = (height - dispH) / 2;
    this.add.image(width / 2, height / 2, "arena-bg").setScale(scale).setDepth(0);
    const fx = (n: number) => left + dispW * n;
    const fy = (n: number) => top + dispH * n;
    this.playLeft = fx(ARENA.playLeft);
    this.playRight = fx(ARENA.playRight);
    this.playTop = fy(ARENA.playTop);
    this.playBottom = fy(ARENA.playBottom);
    this.shooterX = fx(ARENA.shooterX);
    this.shooterY = fy(ARENA.shooterY);
    this.nextX = fx(ARENA.nextX);
    this.nextY = fy(ARENA.nextY);
  }

  private publishAnchors() {
    if (typeof window === "undefined") return;
    const canvas = this.game.canvas;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = rect.width / this.config.width;
    const sy = rect.height / this.config.height;
    const locate = (kind: "bomb" | "stone") => {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = this.grid[r]?.[c];
          if (cell?.kind !== kind) continue;
          return {
            left: rect.left + cell.sprite.x * sx,
            top: rect.top + cell.sprite.y * sy,
          };
        }
      }
      return null;
    };
    const shooter = {
      left: rect.left + this.shooterX * sx,
      top: rect.top + this.shooterY * sy,
    };
    window.dispatchEvent(
      new CustomEvent("bubblelab:anchors", {
        detail: { bomb: locate("bomb"), stone: locate("stone"), shooter },
      })
    );
  }

  private drawDangerLine() {
    const g = this.add.graphics().setDepth(5);
    g.lineStyle(2, 0xff66aa, 0.45);
    const dash = 10;
    const start = this.playLeft + 8;
    const end = this.playRight - 8;
    for (let x = start; x < end; x += dash * 2) {
      g.strokeLineShape(new Phaser.Geom.Line(x, this.dangerLineY, Math.min(x + dash, end), this.dangerLineY));
    }
  }

  private buildGrid() {
    this.grid = [];
    for (let r = 0; r < ROWS; r++) {
      const row: (GridCell | null)[] = [];
      const colCount = r % 2 === 0 ? COLS : COLS - 1;
      for (let c = 0; c < COLS; c++) {
        if (c >= colCount) {
          row.push(null);
          continue;
        }
        const kind = this.randomColor();
        const { x, y } = this.cellToWorld(r, c);
        const sprite = this.spawnBubbleImage(x, y, kind);
        row.push({ kind, sprite });
      }
      this.grid.push(row);
    }
    this.addIdleShimmer();
  }

  private addIdleShimmer() {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.grid[r][c];
        if (!cell) continue;
        this.tweens.add({
          targets: cell.sprite,
          y: cell.sprite.y - 1.2,
          duration: 1400 + (r + c) * 40,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      }
    }
  }

  private seedOutcomeLayout(outcome: TargetOutcome) {
    if (outcome === "win" || outcome === "jackpot") {
      this.paintCluster(2, 5, 3, "green");
    } else if (outcome === "near_miss") {
      this.paintCluster(3, 4, 2, "yellow");
      this.paintCluster(3, 6, 2, "yellow");
    }
  }

  private paintCluster(row: number, col: number, radius: number, color: BubbleColor) {
    for (let r = row; r < row + radius && r < ROWS; r++) {
      for (let c = col - 1; c <= col + 1; c++) {
        if (c < 0 || c >= COLS) continue;
        if (!this.grid[r]?.[c]) continue;
        this.replaceCellKind(r, c, color);
      }
    }
  }

  private replaceCellKind(r: number, c: number, kind: BubbleKind) {
    const cell = this.grid[r]?.[c];
    if (!cell) return;
    cell.sprite.destroy();
    const { x, y } = this.cellToWorld(r, c);
    cell.kind = kind;
    cell.sprite = this.spawnBubbleImage(x, y, kind);
  }

  private cellToWorld(row: number, col: number) {
    const stagger = row % 2 === 0 ? 0 : this.bubbleRadius;
    const x = this.playLeft + stagger + this.bubbleRadius + col * this.bubbleRadius * 2;
    const y = this.playTop + this.bubbleRadius + row * (this.bubbleRadius * 1.75);
    return { x, y };
  }

  private spawnBubbleImage(x: number, y: number, kind: BubbleKind) {
    const key = TEXTURE[kind];
    const img = this.add.image(x, y, key).setOrigin(0.5, 0.5);
    const body = this.bubbleRadius * 2.15;
    img.setDisplaySize(body, body * (img.height / img.width));
    img.setDepth(8);
    return img;
  }

  private spawnCompanion() {
    if (!this.textures.exists("companion")) return;
    const displayW = Math.min(78, (this.shooterX - this.playLeft) * 0.42);
    const image = this.add.image(0, 0, "companion").setOrigin(0.5, 0.5);
    const displayH = displayW * (image.height / image.width);
    image.setDisplaySize(displayW, displayH);
    const x = Math.max(this.playLeft + displayW * 0.55, this.playLeft + 8);
    const y = this.shooterY - displayH * 0.08;
    image.setPosition(x, y);
    image.setDepth(13);
    this.companion = image;
    this.companionBaseY = y;
    this.bobCompanion();
  }

  private bobCompanion() {
    if (!this.companion) return;
    this.tweens.add({
      targets: this.companion,
      y: this.companionBaseY - 5,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  private cheerCompanion() {
    if (!this.companion) return;
    this.tweens.killTweensOf(this.companion);
    this.tweens.add({
      targets: this.companion,
      y: this.companionBaseY - 14,
      duration: 180,
      yoyo: true,
      ease: "Sine.easeOut",
      onComplete: () => this.bobCompanion(),
    });
  }

  private drawShooter() {
    const ring = this.add.circle(this.shooterX, this.shooterY - 6, 36, 0x7c3aed, 0.22);
    ring.setStrokeStyle(2, 0xc4b5fd, 0.55);
    ring.setDepth(9);
    this.tweens.add({
      targets: ring,
      scale: { from: 1, to: 1.06 },
      duration: 900,
      yoyo: true,
      repeat: -1,
    });

    this.currentBubble = this.spawnBubbleImage(this.shooterX, this.shooterY, this.currentKind);
    this.currentBubble.setDepth(12);

    this.nextBubble = this.spawnBubbleImage(this.nextX, this.nextY, this.nextKind);
    const small = this.bubbleRadius * 1.55;
    this.nextBubble.setDisplaySize(small, small * (this.nextBubble.height / this.nextBubble.width));
    this.nextBubble.setDepth(11);
    this.nextLabel = this.add
      .text(this.nextX, this.nextY + this.bubbleRadius + 14, "PRÓXIMA", {
        fontFamily: "system-ui",
        fontSize: "10px",
        color: "#e9d5ff",
      })
      .setOrigin(0.5)
      .setDepth(11);
  }

  private gatherOccupied() {
    const list: { x: number; y: number; row: number; col: number }[] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.grid[r][c];
        if (!cell) continue;
        list.push({ x: cell.sprite.x, y: cell.sprite.y, row: r, col: c });
      }
    }
    return list;
  }

  private computeAimTrace() {
    return traceAim(
      this.shooterX,
      this.shooterY - 24,
      this.aimAngle,
      this.playRight + this.playLeft,
      this.playTop,
      this.playLeft
    );
  }

  private drawAimPreview() {
    if (!this.ghostLine) return;
    this.ghostLine.clear();
    const { points } = this.computeAimTrace();
    if (points.length < 2) return;

    this.ghostLine.lineStyle(2, 0xffffff, 0.55);
    let draw = false;
    points.forEach((pt, idx) => {
      if (idx === 0) {
        this.ghostLine!.beginPath();
        this.ghostLine!.moveTo(pt.x, pt.y);
        return;
      }
      draw = !draw;
      if (draw) this.ghostLine!.lineTo(pt.x, pt.y);
      else this.ghostLine!.moveTo(pt.x, pt.y);
    });
    this.ghostLine.strokePath();

    const last = points[points.length - 1];
    const ghost = this.add
      .image(last.x, last.y, TEXTURE[this.currentKind])
      .setDisplaySize(this.bubbleRadius * 1.5, this.bubbleRadius * 1.5)
      .setAlpha(0.35)
      .setDepth(14);
    this.time.delayedCall(16, () => ghost.destroy());
  }

  private findAttachSlot(
    hit: { row: number; col: number; x: number; y: number } | null,
    endX: number,
    endY: number
  ) {
    if (hit) {
      const occupied = this.grid[hit.row][hit.col];
      if (occupied?.kind === "bomb") {
        return { type: "bomb" as const, row: hit.row, col: hit.col, x: hit.x, y: hit.y };
      }
      const neighbors = this.hexNeighbors(hit.row, hit.col);
      let best: { r: number; c: number; d: number } | null = null;
      for (const { r, c } of neighbors) {
        if (this.grid[r]?.[c]) continue;
        const w = this.cellToWorld(r, c);
        const d = (w.x - endX) ** 2 + (w.y - endY) ** 2;
        if (!best || d < best.d) best = { r, c, d };
      }
      if (best) {
        const w = this.cellToWorld(best.r, best.c);
        return { type: "place" as const, row: best.r, col: best.c, x: w.x, y: w.y };
      }
    }

    const row = 0;
    const stagger = 0;
    let bestCol = 0;
    let bestD = Infinity;
    for (let c = 0; c < COLS; c++) {
      if (this.grid[row][c]) continue;
      const x = this.playLeft + stagger + this.bubbleRadius + c * this.bubbleRadius * 2;
      const d = Math.abs(x - endX);
      if (d < bestD) {
        bestD = d;
        bestCol = c;
      }
    }
    const w = this.cellToWorld(row, bestCol);
    return { type: "place" as const, row, col: bestCol, x: w.x, y: w.y };
  }

  private fireShot() {
    this.canShoot = false;
    this.callbacks.onShotFired?.();

    const trace = this.computeAimTrace();
    const hit = firstBubbleHitOnPath(trace.points, this.gatherOccupied(), this.bubbleRadius);
    const attach = this.findAttachSlot(hit, trace.end.x, trace.end.y);

    const projectile = this.spawnBubbleImage(this.shooterX, this.shooterY - 24, this.currentKind);
    projectile.setDepth(13);

    const distance = Phaser.Math.Distance.Between(projectile.x, projectile.y, attach.x, attach.y);
    const duration = Math.min(420, Math.max(160, distance * 1.2));

    this.tweens.add({
      targets: projectile,
      x: attach.x,
      y: attach.y,
      duration,
      ease: "Cubic.easeIn",
      onComplete: () => {
        projectile.destroy();
        if (attach.type === "bomb") {
          this.explodeBomb(attach.row, attach.col);
          this.dropFloatingClusters();
          this.scheduleServerOutcome();
          return;
        }
        this.placeShotBubble(attach.row, attach.col, this.currentKind);
        this.resolveAfterPlacement(attach.row, attach.col);
        this.scheduleServerOutcome();
      },
    });

    this.rotateShooterQueue();
  }

  private rotateShooterQueue() {
    this.currentKind = this.nextKind;
    this.nextKind = this.randomColor();
    this.currentBubble?.destroy();
    this.nextBubble?.destroy();
    this.currentBubble = this.spawnBubbleImage(this.shooterX, this.shooterY, this.currentKind);
    this.currentBubble.setDepth(12);
    this.nextBubble = this.spawnBubbleImage(this.nextX, this.nextY, this.nextKind);
    const small = this.bubbleRadius * 1.55;
    this.nextBubble.setDisplaySize(small, small * (this.nextBubble.height / this.nextBubble.width));
    this.nextBubble.setDepth(11);
  }

  private placeShotBubble(row: number, col: number, kind: BubbleKind) {
    if (this.grid[row]?.[col]) {
      this.replaceCellKind(row, col, kind);
      return;
    }
    const { x, y } = this.cellToWorld(row, col);
    const sprite = this.spawnBubbleImage(x, y, kind);
    this.grid[row][col] = { kind, sprite };
  }

  private resolveAfterPlacement(row: number, col: number) {
    const cell = this.grid[row][col];
    if (!cell) return;
    if (cell.kind === "stone") {
      this.dropFloatingClusters();
      return;
    }
    const matches = this.floodSameColor(row, col);
    if (matches.length >= 3) {
      this.callbacks.onPlaySound?.(matches.length > 4 ? "combo" : "pop");
      this.cheerCompanion();
      matches.forEach(({ r, c }) => this.burstCell(r, c));
      this.dropFloatingClusters();
    }
  }

  private scheduleServerOutcome() {
    if (this.shotResolved) return;
    this.shotResolved = true;
    const outcome = this.config.targetOutcome;

    this.time.delayedCall(480, () => {
      if (outcome === "win" || outcome === "jackpot") {
        this.cameras.main.flash(160, 90, 255, 90);
        this.callbacks.onOutcome(outcome, (outcome === "jackpot" ? 5000 : 1200) * this.config.multiplier);
      } else if (outcome === "near_miss") {
        this.cameras.main.shake(140, 0.01);
        this.callbacks.onNearMiss();
        this.callbacks.onOutcome("near_miss", 0);
      } else {
        this.callbacks.onOutcome("loss", 0);
      }

      if (this.bubblesCrossedDanger()) {
        this.cameras.main.shake(200, 0.02);
      }
    });
  }

  private bubblesCrossedDanger(): boolean {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.grid[r][c];
        if (cell && cell.sprite.y >= this.dangerLineY) return true;
      }
    }
    return false;
  }

  private hexNeighbors(r: number, c: number) {
    const even = r % 2 === 0;
    const deltas = even
      ? [
          [-1, 0],
          [-1, -1],
          [0, -1],
          [0, 1],
          [1, 0],
          [1, -1],
        ]
      : [
          [-1, 0],
          [-1, 1],
          [0, -1],
          [0, 1],
          [1, 0],
          [1, 1],
        ];
    return deltas
      .map(([dr, dc]) => ({ r: r + dr, c: c + dc }))
      .filter(({ r: rr, c: cc }) => rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS);
  }

  private burstCell(r: number, c: number) {
    const target = this.grid[r][c];
    if (!target) return;
    this.popEmitter?.explode(10, target.sprite.x, target.sprite.y);
    this.tweens.add({
      targets: target.sprite,
      scale: 1.6,
      alpha: 0,
      duration: 200,
      ease: "Quad.easeOut",
      onComplete: () => target.sprite.destroy(),
    });
    this.grid[r][c] = null;
  }

  private explodeBomb(row: number, col: number) {
    this.callbacks.onPlaySound?.("bomb");
    this.cheerCompanion();
    const cell = this.grid[row][col];
    if (cell) this.bombFlash?.explode(18, cell.sprite.x, cell.sprite.y);

    const radius = 1;
    for (let r = row - radius; r <= row + radius; r++) {
      for (let c = col - radius; c <= col + radius; c++) {
        if (r === row && c === col) continue;
        const t = this.grid[r]?.[c];
        if (!t || t.kind === "stone") continue;
        this.burstCell(r, c);
      }
    }
    this.burstCell(row, col);
    this.cameras.main.shake(150, 0.018);
  }

  private dropFloatingClusters() {
    const anchored = new Set<string>();
    const queue: { r: number; c: number }[] = [];
    for (let c = 0; c < COLS; c++) {
      if (this.grid[0][c]) queue.push({ r: 0, c });
    }
    while (queue.length) {
      const { r, c } = queue.shift()!;
      const key = `${r},${c}`;
      if (anchored.has(key)) continue;
      if (!this.grid[r][c]) continue;
      anchored.add(key);
      this.hexNeighbors(r, c).forEach((n) => queue.push(n));
    }

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.grid[r][c];
        if (!cell) continue;
        const key = `${r},${c}`;
        if (anchored.has(key)) continue;
        if (cell.kind === "stone") {
          this.tweens.add({
            targets: cell.sprite,
            y: this.config.height + 48,
            rotation: 0.4,
            alpha: 0.5,
            duration: 620,
            ease: "Quad.easeIn",
            onComplete: () => cell.sprite.destroy(),
          });
        } else {
          this.tweens.add({
            targets: cell.sprite,
            y: this.config.height + 40,
            alpha: 0.55,
            duration: 520,
            ease: "Quad.easeIn",
            onComplete: () => cell.sprite.destroy(),
          });
        }
        this.grid[r][c] = null;
      }
    }
  }

  private placeSpecial(row: number, col: number, kind: BubbleKind) {
    if (!this.grid[row]?.[col]) return;
    this.replaceCellKind(row, col, kind);
  }

  private floodSameColor(startR: number, startC: number) {
    const start = this.grid[startR]?.[startC];
    if (!start) return [] as { r: number; c: number }[];
    const targetKind = start.kind;
    if (targetKind === "bomb" || targetKind === "stone") return [];

    const visited = new Set<string>();
    const queue: { r: number; c: number }[] = [{ r: startR, c: startC }];
    const matches: { r: number; c: number }[] = [];

    while (queue.length) {
      const { r, c } = queue.shift()!;
      const key = `${r},${c}`;
      if (visited.has(key)) continue;
      visited.add(key);
      const cell = this.grid[r]?.[c];
      if (!cell || cell.kind !== targetKind) continue;
      matches.push({ r, c });
      this.hexNeighbors(r, c).forEach((n) => queue.push(n));
    }
    return matches;
  }

  private randomColor(): BubbleColor {
    return COLORS[Phaser.Math.Between(0, COLORS.length - 1)];
  }
}

export function bootBubbleLabGame(
  parent: HTMLElement,
  config: GameEngineConfig,
  callbacks: GameEngineCallbacks
): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: config.width,
    height: config.height,
    backgroundColor: "#1a0b2e",
    scene: [GameScene],
    physics: { default: "arcade" },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    fps: { target: 60, forceSetTimeOut: false },
    render: { antialias: true, pixelArt: false, roundPixels: true },
    powerPreference: "high-performance",
  });
  game.scene.start("GameScene", { config, callbacks });
  return game;
}