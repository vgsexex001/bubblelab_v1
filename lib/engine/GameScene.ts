import Phaser from "phaser";
import type {
  BubbleColor,
  BubbleKind,
  GameEngineCallbacks,
  GameEngineConfig,
  TargetOutcome,
} from "@/lib/engine/types";
import { asset } from "@/lib/assets/paths";
import { clipPathAtFirstHit, pointAlong, traceAim, type Point } from "@/lib/engine/aimPhysics";
import { GRID_COLS, GRID_ROWS } from "@/lib/engine/gridFit.mjs";
import { layoutArena } from "@/lib/engine/arenaLayout.mjs";
import { aimAngleFromPoints, clientToWorld } from "@/lib/engine/pointerWorld.mjs";
import {
  bombCells,
  chooseAttach,
  colCount,
  floodSameColor,
  floatingCells,
} from "@/lib/engine/gridRules.mjs";

const COLORS: BubbleColor[] = ["red", "green", "blue", "yellow", "purple", "orange"];

const ROWS = GRID_ROWS;
const COLS = GRID_COLS;

let shotsFired = 0;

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
  private landingGhost?: Phaser.GameObjects.Image;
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
  private mascotX = 0;
  private bubbleRadius = 16;
  private lastPointer = { x: 0, y: 0 };
  private lastSegment = { x1: 0, y1: 0, x2: 0, y2: 0 };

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
    this.placeArena();
    const gridBottom =
      this.playTop + this.bubbleRadius + (ROWS - 1) * this.bubbleRadius * 1.75 + this.bubbleRadius;
    this.dangerLineY = Math.min(this.shooterY - 48, gridBottom + (this.shooterY - gridBottom) * 0.42);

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

    this.sharpenTextures();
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

    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      this.isDragging = true;
      this.aimAtPointer(p);
    });

    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (!this.isDragging) return;
      this.aimAtPointer(p);
    });

    this.input.on("pointerup", () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (!this.canShoot || this.shotResolved) return;
      this.fireShot();
    });

    this.landingGhost = this.add
      .image(this.shooterX, this.shooterY, TEXTURE[this.currentKind])
      .setDisplaySize(this.bubbleRadius * 1.5, this.bubbleRadius * 1.5)
      .setAlpha(0.4)
      .setDepth(14)
      .setVisible(false);
    this.drawAimPreview();
    this.publishProbe();
    this.time.delayedCall(180, () => this.publishAnchors());
    this.scale.on("resize", () => this.publishAnchors());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.removeAllListeners();
      this.tweens.killAll();
      this.landingGhost?.destroy();
    });
  }

  /** Encaixa a arte sem esticar. O canvas já segue a proporção, então não há faixa lateral. */
  private placeArena() {
    const { width, height } = this.config;
    const source = this.textures.get("arena-bg").getSourceImage() as { width: number; height: number };
    const fitted = layoutArena(width, height, source.width, source.height);
    this.add
      .image(width / 2, height / 2, "arena-bg")
      .setScale(fitted.scale)
      .setDepth(0);
    this.playLeft = fitted.playLeft;
    this.playRight = fitted.playRight;
    this.playTop = fitted.playTop;
    this.playBottom = fitted.playBottom;
    this.shooterX = fitted.shooterX;
    this.shooterY = fitted.shooterY;
    this.nextX = fitted.nextX;
    this.nextY = fitted.nextY;
    this.mascotX = fitted.mascotX;
    this.bubbleRadius = fitted.radius;
  }

  private sharpenTextures() {
    const mode = Phaser.Textures.FilterMode.LINEAR;
    this.textures.getTextureKeys().forEach((key) => {
      if (key === "__MISSING") return;
      this.textures.get(key).setFilter(mode);
    });
  }

  private clientFromEvent(event: Event) {
    if ("touches" in event || "changedTouches" in event) {
      const touchEvent = event as TouchEvent;
      const touch = touchEvent.touches?.[0] || touchEvent.changedTouches?.[0];
      if (!touch) return null;
      return { x: touch.clientX, y: touch.clientY };
    }
    if ("clientX" in event && "clientY" in event) {
      const mouse = event as MouseEvent;
      return { x: mouse.clientX, y: mouse.clientY };
    }
    return null;
  }

  private aimAtPointer(pointer: Phaser.Input.Pointer) {
    const canvas = this.game.canvas;
    const rect = canvas.getBoundingClientRect();
    const client = pointer.event ? this.clientFromEvent(pointer.event) : null;
    const world = client
      ? clientToWorld(client.x, client.y, rect, this.config.width, this.config.height)
      : { x: pointer.x, y: pointer.y };
    if (!world) return;
    this.lastPointer = world;
    this.aimAngle = aimAngleFromPoints(this.shooterX, this.shooterY, world.x, world.y);
    this.drawAimPreview();
    this.publishProbe();
  }

  private publishProbe() {
    if (typeof window === "undefined") return;
    const game = this.game;
    const canvas = game.canvas;
    (window as Window & {
      __bubblelab?: {
        fps: () => number;
        textures: () => number;
        shots: number;
        worldWidth: number;
        worldHeight: number;
        backingWidth: number;
        cssWidth: number;
        aimAngle: number;
        shooterX: number;
        shooterY: number;
        pointerX: number;
        pointerY: number;
        segmentX1: number;
        segmentY1: number;
        segmentX2: number;
        segmentY2: number;
      };
    }).__bubblelab = {
      fps: () => game.loop.actualFps,
      textures: () => Object.keys(game.textures.list).length,
      shots: shotsFired,
      worldWidth: this.config.width,
      worldHeight: this.config.height,
      backingWidth: canvas.width,
      cssWidth: canvas.clientWidth,
      aimAngle: this.aimAngle,
      shooterX: this.shooterX,
      shooterY: this.shooterY,
      pointerX: this.lastPointer.x,
      pointerY: this.lastPointer.y,
      segmentX1: this.lastSegment.x1,
      segmentY1: this.lastSegment.y1,
      segmentX2: this.lastSegment.x2,
      segmentY2: this.lastSegment.y2,
    };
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
      const columns = colCount(r);
      for (let c = 0; c < COLS; c++) {
        if (c >= columns) {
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
    const displayW = Math.min(72, (this.shooterX - this.playLeft) * 0.38);
    const image = this.add.image(0, 0, "companion").setOrigin(0.5, 0.5);
    const displayH = displayW * (image.height / image.width);
    image.setDisplaySize(displayW, displayH);
    const x = Math.max(this.playLeft + displayW * 0.48, Math.min(this.mascotX, this.shooterX - displayW));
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
    this.currentBubble = this.spawnBubbleImage(this.shooterX, this.shooterY, this.currentKind);
    this.currentBubble.setDepth(12);

    this.nextBubble = this.spawnBubbleImage(this.nextX, this.nextY, this.nextKind);
    const small = this.bubbleRadius * 1.45;
    this.nextBubble.setDisplaySize(small, small * (this.nextBubble.height / this.nextBubble.width));
    this.nextBubble.setDepth(11);
    const labelY = Math.min(this.config.height - 10, this.nextY + small * 0.72 + 12);
    this.nextLabel = this.add
      .text(this.nextX, labelY, "PRÓXIMA", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#fff8e7",
        stroke: "#140828",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(14);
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

  private kindMatrix() {
    return this.grid.map((row) => row.map((cell) => cell?.kind ?? null));
  }

  private planShot() {
    const trace = this.computeAimTrace();
    const occupied = this.gatherOccupied();
    const hitRadius = this.bubbleRadius * 1.85;
    const clipped = clipPathAtFirstHit(trace.points, occupied, hitRadius);
    const attach = chooseAttach(
      this.kindMatrix(),
      clipped.hit,
      clipped.approach.x,
      clipped.approach.y,
      clipped.impact.x,
      (row: number, col: number) => this.cellToWorld(row, col)
    );
    const path: Point[] = clipped.points.slice();
    const last = path[path.length - 1];
    if (!last || Math.hypot(last.x - attach.x, last.y - attach.y) > 0.5) {
      path.push({ x: attach.x, y: attach.y });
    }
    return { path, attach };
  }

  private drawAimPreview() {
    if (!this.ghostLine || !this.landingGhost) return;
    this.ghostLine.clear();
    const { path, attach } = this.planShot();
    if (path.length < 2) {
      this.landingGhost.setVisible(false);
      return;
    }

    this.ghostLine.lineStyle(3, 0xfff6d0, 0.95);
    let draw = false;
    path.forEach((pt, idx) => {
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

    this.landingGhost
      .setTexture(TEXTURE[this.currentKind])
      .setPosition(attach.x, attach.y)
      .setVisible(true);
    const next = path[1];
    if (next) {
      this.lastSegment = { x1: path[0].x, y1: path[0].y, x2: next.x, y2: next.y };
    }
  }

  private fireShot() {
    this.canShoot = false;
    this.callbacks.onShotFired?.();
    shotsFired += 1;
    this.publishProbe();

    const { path, attach } = this.planShot();
    const projectile = this.spawnBubbleImage(this.shooterX, this.shooterY - 24, this.currentKind);
    projectile.setDepth(13);
    const travel = { t: 0 };
    let length = 0;
    for (let i = 1; i < path.length; i++) {
      length += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    }
    const duration = Math.min(520, Math.max(180, length * 0.85));

    this.tweens.add({
      targets: travel,
      t: 1,
      duration,
      ease: "Linear",
      onUpdate: () => {
        const point = pointAlong(path, travel.t);
        projectile.setPosition(point.x, point.y);
      },
      onComplete: () => {
        projectile.destroy();
        let removed = 0;
        if (attach.type === "bomb") {
          removed = this.explodeBomb(attach.row, attach.col) + this.dropFloatingClusters();
        } else {
          this.placeShotBubble(attach.row, attach.col, this.currentKind);
          removed = this.resolveAfterPlacement(attach.row, attach.col);
        }
        this.finishShot(removed);
      },
    });

    this.rotateShooterQueue();
  }

  private finishShot(removed: number) {
    if (this.config.trainingMode) {
      if (removed > 0) this.callbacks.onTrainingScore?.(removed);
      this.canShoot = true;
      this.drawAimPreview();
      return;
    }
    this.scheduleServerOutcome();
  }

  private rotateShooterQueue() {
    this.currentKind = this.nextKind;
    this.nextKind = this.randomColor();
    this.currentBubble?.destroy();
    this.nextBubble?.destroy();
    this.currentBubble = this.spawnBubbleImage(this.shooterX, this.shooterY, this.currentKind);
    this.currentBubble.setDepth(12);
    this.nextBubble = this.spawnBubbleImage(this.nextX, this.nextY, this.nextKind);
    const small = this.bubbleRadius * 1.45;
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
    if (!cell) return 0;
    if (cell.kind === "stone") return this.dropFloatingClusters();
    const matches = floodSameColor(this.kindMatrix(), row, col) as { r: number; c: number }[];
    if (matches.length < 3) return 0;
    this.callbacks.onPlaySound?.(matches.length > 4 ? "combo" : "pop");
    this.cheerCompanion();
    matches.forEach(({ r, c }) => this.burstCell(r, c));
    return matches.length + this.dropFloatingClusters();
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
    const targets = bombCells(this.kindMatrix(), row, col) as { r: number; c: number }[];
    targets.forEach(({ r, c }) => this.burstCell(r, c));
    this.cameras.main.shake(150, 0.018);
    return targets.length;
  }

  private dropFloatingClusters() {
    const loose = floatingCells(this.kindMatrix()) as { r: number; c: number; kind: string }[];
    for (const item of loose) {
      const cell = this.grid[item.r]?.[item.c];
      if (!cell) continue;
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
      this.grid[item.r][item.c] = null;
    }
    return loose.length;
  }

  private placeSpecial(row: number, col: number, kind: BubbleKind) {
    if (!this.grid[row]?.[col]) return;
    this.replaceCellKind(row, col, kind);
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
  const safari =
    typeof navigator !== "undefined" &&
    /AppleWebKit/i.test(navigator.userAgent) &&
    !/Chrome|Chromium|Edg/i.test(navigator.userAgent);
  const game = new Phaser.Game({
    type: safari && navigator.webdriver ? Phaser.CANVAS : Phaser.AUTO,
    parent,
    width: config.width,
    height: config.height,
    backgroundColor: "#1a0b2e",
    scene: [GameScene],
    scale: {
      mode: Phaser.Scale.NONE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    fps: { target: 60, forceSetTimeOut: false },
    render: {
      antialias: true,
      antialiasGL: true,
      pixelArt: false,
      roundPixels: false,
      mipmapFilter: "LINEAR",
    },
  });
  game.scene.start("GameScene", { config, callbacks });
  return game;
}