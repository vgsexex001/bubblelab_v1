import Phaser from "phaser";
import type {
  BubbleColor,
  BubbleKind,
  GameEngineCallbacks,
  GameEngineConfig,
  TargetOutcome,
} from "@/lib/engine/types";

const COLORS: BubbleColor[] = ["red", "green", "blue", "yellow", "purple", "orange"];

const ROWS = 8;
const COLS = 11;
const BUBBLE_RADIUS = 18;
const GRID_OFFSET_Y = 52;
const WALL_PAD = 22;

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
  private dangerLine?: Phaser.GameObjects.Graphics;
  private popEmitter?: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() {
    super({ key: "GameScene" });
  }

  init(data: { config: GameEngineConfig; callbacks: GameEngineCallbacks }) {
    this.config = data.config;
    this.callbacks = data.callbacks;
  }

  preload() {
    if (this.textures.exists("arena-bg")) return;
    this.load.image("arena-bg", "/assets/backgrounds/forest-arena.jpg");
    (Object.values(TEXTURE) as string[]).forEach((key) => {
      const file = key.replace("bubble-", "");
      this.load.image(key, `/assets/game/bubble-${file}.svg`);
    });
  }

  create() {
    const { width, height } = this.config;
    this.shooterX = width / 2;
    this.shooterY = height - 64;

    this.add
      .image(width / 2, height / 2, "arena-bg")
      .setDisplaySize(width, height)
      .setAlpha(0.92)
      .setDepth(0);

    const vignette = this.add.graphics().setDepth(1);
    vignette.fillGradientStyle(0x1a0b2e, 0x1a0b2e, 0x000000, 0x000000, 0.35, 0.35, 0.55, 0.55);
    vignette.fillRect(0, 0, width, height);

    this.popEmitter = this.add.particles(0, 0, "bubble-green", {
      lifespan: 380,
      speed: { min: 60, max: 180 },
      scale: { start: 0.35, end: 0 },
      alpha: { start: 0.9, end: 0 },
      emitting: false,
      blendMode: "ADD",
    });
    this.popEmitter.setDepth(20);

    this.buildGrid();
    if (this.config.trainingMode) {
      this.placeSpecial(2, 3, "bomb");
      this.placeSpecial(2, 8, "stone");
    }
    this.seedOutcomeLayout(this.config.targetOutcome);

    this.currentKind = this.randomColor();
    this.nextKind = this.randomColor();
    this.drawShooter();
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
  }

  private drawDangerLine() {
    const y = this.shooterY - 140;
    this.dangerLine = this.add.graphics().setDepth(5);
    this.dangerLine.lineStyle(2, 0xff66aa, 0.45);
    const dash = 10;
    for (let x = 16; x < this.config.width - 16; x += dash * 2) {
      this.dangerLine.strokeLineShape(
        new Phaser.Geom.Line(x, y, Math.min(x + dash, this.config.width - 16), y)
      );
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
        const cell = this.grid[r]?.[c];
        if (!cell) continue;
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
    const stagger = row % 2 === 0 ? 0 : BUBBLE_RADIUS;
    const x = stagger + BUBBLE_RADIUS + col * BUBBLE_RADIUS * 2 + WALL_PAD;
    const y = GRID_OFFSET_Y + row * (BUBBLE_RADIUS * 1.75);
    return { x, y };
  }

  private spawnBubbleImage(x: number, y: number, kind: BubbleKind) {
    const key = TEXTURE[kind];
    const img = this.add.image(x, y, key).setDisplaySize(BUBBLE_RADIUS * 2.1, BUBBLE_RADIUS * 2.1);
    img.setDepth(8);
    return img;
  }

  private drawShooter() {
    const ring = this.add.circle(this.shooterX, this.shooterY - 6, 34, 0x7c3aed, 0.2);
    ring.setStrokeStyle(2, 0xc4b5fd, 0.55);
    ring.setDepth(9);

    this.currentBubble = this.spawnBubbleImage(this.shooterX, this.shooterY - 8, this.currentKind);
    this.currentBubble.setDepth(12);

    const nx = this.config.width - 48;
    this.nextBubble = this.spawnBubbleImage(nx, this.shooterY, this.nextKind);
    this.nextBubble.setDisplaySize(BUBBLE_RADIUS * 1.6, BUBBLE_RADIUS * 1.6);
    this.nextBubble.setDepth(11);
    this.nextLabel = this.add
      .text(nx, this.shooterY + 22, "PRÓXIMA", {
        fontFamily: "system-ui",
        fontSize: "10px",
        color: "#e9d5ff",
      })
      .setOrigin(0.5)
      .setDepth(11);
  }

  private computeAimPath(): { x: number; y: number }[] {
    const w = this.config.width;
    let x = this.shooterX;
    let y = this.shooterY - 24;
    let angle = this.aimAngle;
    const points: { x: number; y: number }[] = [{ x, y }];
    const step = 5;
    const max = 260;
    const minX = WALL_PAD;
    const maxX = w - WALL_PAD;

    for (let i = 0; i < max; i++) {
      const nx = x + Math.cos(angle) * step;
      const ny = y + Math.sin(angle) * step;

      if (ny <= GRID_OFFSET_Y) {
        points.push({ x: nx, y: GRID_OFFSET_Y });
        break;
      }

      if (nx <= minX) {
        x = minX;
        angle = Math.PI - angle;
        points.push({ x, y });
        continue;
      }
      if (nx >= maxX) {
        x = maxX;
        angle = Math.PI - angle;
        points.push({ x, y });
        continue;
      }

      x = nx;
      y = ny;
      if (i % 3 === 0) points.push({ x, y });
    }
    return points;
  }

  private drawAimPreview() {
    if (!this.ghostLine) return;
    this.ghostLine.clear();
    const path = this.computeAimPath();
    if (path.length < 2) return;

    this.ghostLine.lineStyle(2, 0xffffff, 0.5);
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

    const last = path[path.length - 1];
    const ghost = this.add
      .image(last.x, last.y, TEXTURE[this.currentKind])
      .setDisplaySize(BUBBLE_RADIUS * 1.6, BUBBLE_RADIUS * 1.6)
      .setAlpha(0.35)
      .setDepth(14);
    this.time.delayedCall(16, () => ghost.destroy());
  }

  private fireShot() {
    this.canShoot = false;
    this.callbacks.onShotFired?.();

    const projectile = this.spawnBubbleImage(this.shooterX, this.shooterY - 24, this.currentKind);
    projectile.setDepth(13);

    const path = this.computeAimPath();
    const last = path[path.length - 1];
    const duration = 280;

    this.tweens.add({
      targets: projectile,
      x: last.x,
      y: last.y,
      duration,
      ease: "Cubic.easeIn",
      onComplete: () => {
        const hit = this.worldToCell(last.x, last.y);
        projectile.destroy();
        this.resolveOutcome({ ...last, row: hit.row, col: hit.col });
      },
    });

    this.currentKind = this.nextKind;
    this.nextKind = this.randomColor();
    this.currentBubble?.destroy();
    this.nextBubble?.destroy();
    this.currentBubble = this.spawnBubbleImage(this.shooterX, this.shooterY - 8, this.currentKind);
    this.currentBubble.setDepth(12);
    const nx = this.config.width - 48;
    this.nextBubble = this.spawnBubbleImage(nx, this.shooterY, this.nextKind);
    this.nextBubble.setDisplaySize(BUBBLE_RADIUS * 1.6, BUBBLE_RADIUS * 1.6);
    this.nextBubble.setDepth(11);
  }

  private worldToCell(x: number, y: number) {
    const row = Math.max(
      0,
      Math.min(ROWS - 1, Math.round((y - GRID_OFFSET_Y) / (BUBBLE_RADIUS * 1.75)))
    );
    const stagger = row % 2 === 0 ? 0 : BUBBLE_RADIUS;
    const col = Math.max(0, Math.min(COLS - 1, Math.round((x - WALL_PAD - stagger - BUBBLE_RADIUS) / (BUBBLE_RADIUS * 2))));
    return { row, col };
  }

  private resolveOutcome(target: { x: number; y: number; row: number; col: number }) {
    if (this.shotResolved) return;
    this.shotResolved = true;

    const outcome = this.config.targetOutcome;

    if (outcome === "win" || outcome === "jackpot") {
      this.cameras.main.flash(180, 90, 255, 100);
      this.popCluster(target.row, target.col, true);
      const score = outcome === "jackpot" ? 5000 : 1200;
      this.time.delayedCall(450, () => this.callbacks.onOutcome(outcome, score * this.config.multiplier));
      return;
    }

    if (outcome === "near_miss") {
      this.cameras.main.shake(160, 0.01);
      this.callbacks.onNearMiss();
      this.callbacks.onOutcome("near_miss", 0);
      return;
    }

    this.popCluster(target.row, target.col, false);
    this.callbacks.onOutcome("loss", 0);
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

  private popCluster(row: number, col: number, withDrop: boolean) {
    const cell = this.grid[row]?.[col];
    if (!cell) return;
    if (cell.kind === "stone") return;

    if (cell.kind === "bomb") {
      this.explodeBomb(row, col);
      return;
    }

    const neighbors = this.floodSameColor(row, col);
    if (neighbors.length >= 3) {
      this.callbacks.onPlaySound?.(neighbors.length > 4 ? "combo" : "pop");
      neighbors.forEach(({ r, c }) => this.burstCell(r, c));
      if (withDrop) this.dropFloatingClusters();
    }
  }

  private burstCell(r: number, c: number) {
    const target = this.grid[r][c];
    if (!target) return;
    this.popEmitter?.explode(8, target.sprite.x, target.sprite.y);
    this.tweens.add({
      targets: target.sprite,
      scale: 1.55,
      alpha: 0,
      duration: 200,
      ease: "Quad.easeOut",
      onComplete: () => target.sprite.destroy(),
    });
    this.grid[r][c] = null;
  }

  private explodeBomb(row: number, col: number) {
    this.callbacks.onPlaySound?.("bomb");
    const radius = 1;
    for (let r = row - radius; r <= row + radius; r++) {
      for (let c = col - radius; c <= col + radius; c++) {
        if (r === row && c === col) continue;
        this.burstCell(r, c);
      }
    }
    this.burstCell(row, col);
    this.cameras.main.shake(140, 0.015);
    this.dropFloatingClusters();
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
        this.tweens.add({
          targets: cell.sprite,
          y: this.config.height + 40,
          alpha: 0.6,
          duration: 500,
          ease: "Quad.easeIn",
          onComplete: () => cell.sprite.destroy(),
        });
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
  });
  game.scene.start("GameScene", { config, callbacks });
  return game;
}