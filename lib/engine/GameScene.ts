import Phaser from "phaser";
import type {
  BubbleColor,
  BubbleKind,
  GameEngineCallbacks,
  GameEngineConfig,
  TargetOutcome,
} from "@/lib/engine/types";

const COLORS: BubbleColor[] = ["red", "green", "blue", "yellow", "purple", "orange"];
const COLOR_HEX: Record<BubbleColor, number> = {
  red: 0xff3355,
  green: 0x33ff99,
  blue: 0x3399ff,
  yellow: 0xffee33,
  purple: 0xbb55ff,
  orange: 0xff8833,
};

const ROWS = 8;
const COLS = 11;
const BUBBLE_RADIUS = 18;
const GRID_OFFSET_Y = 48;

interface GridCell {
  kind: BubbleKind;
  sprite: Phaser.GameObjects.Arc | Phaser.GameObjects.Container;
}

export class GameScene extends Phaser.Scene {
  private config!: GameEngineConfig;
  private callbacks!: GameEngineCallbacks;

  private grid: (GridCell | null)[][] = [];
  private shooterX = 0;
  private shooterY = 0;
  private aimAngle = -Math.PI / 2;
  private nextColor: BubbleColor = "green";
  private currentColor: BubbleColor = "blue";
  private ghostLine?: Phaser.GameObjects.Graphics;
  private canShoot = true;
  private shotResolved = false;
  private isDragging = false;

  constructor() {
    super({ key: "GameScene" });
  }

  init(data: { config: GameEngineConfig; callbacks: GameEngineCallbacks }) {
    this.config = data.config;
    this.callbacks = data.callbacks;
  }

  create() {
    this.cameras.main.setBackgroundColor(0x1a0b2e);
    this.shooterX = this.config.width / 2;
    this.shooterY = this.config.height - 56;

    this.buildGrid();
    if (this.config.trainingMode) {
      this.placeSpecial(2, 3, "bomb");
      this.placeSpecial(2, 8, "stone");
    }
    this.seedOutcomeLayout(this.config.targetOutcome);

    this.currentColor = this.randomColor();
    this.nextColor = this.randomColor();
    this.drawShooter();
    this.ghostLine = this.add.graphics();

    this.input.on("pointerdown", () => {
      this.isDragging = true;
    });

    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (!this.isDragging) return;
      const dx = p.x - this.shooterX;
      const dy = this.shooterY - p.y;
      let angle = Math.atan2(dy, dx);
      angle = Phaser.Math.Clamp(angle, -Math.PI + 0.25, -0.25);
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
        const sprite = this.makeBubbleSprite(x, y, kind);
        row.push({ kind, sprite });
      }
      this.grid.push(row);
    }
  }

  private seedOutcomeLayout(outcome: TargetOutcome) {
    if (outcome === "win" || outcome === "jackpot") {
      const r = 2;
      const c = 5;
      this.paintCluster(r, c, 3, "green");
    } else if (outcome === "near_miss") {
      const r = 3;
      this.paintCluster(r, 4, 2, "yellow");
      this.paintCluster(r, 6, 2, "yellow");
    }
  }

  private paintCluster(row: number, col: number, radius: number, color: BubbleColor) {
    for (let r = row; r < row + radius && r < ROWS; r++) {
      for (let c = col - 1; c <= col + 1; c++) {
        if (c < 0 || c >= COLS) continue;
        const cell = this.grid[r]?.[c];
        if (!cell) continue;
        cell.kind = color;
        if ("setFillStyle" in cell.sprite) {
          cell.sprite.setFillStyle(COLOR_HEX[color]);
        }
      }
    }
  }

  private cellToWorld(row: number, col: number) {
    const stagger = row % 2 === 0 ? 0 : BUBBLE_RADIUS;
    const x = stagger + BUBBLE_RADIUS + col * BUBBLE_RADIUS * 2 + 24;
    const y = GRID_OFFSET_Y + row * (BUBBLE_RADIUS * 1.75);
    return { x, y };
  }

  private drawShooter() {
    const barrel = this.add.rectangle(
      this.shooterX,
      this.shooterY,
      56,
      24,
      0x333344
    );
    barrel.setDepth(10);
    const bubble = this.add.circle(
      this.shooterX,
      this.shooterY - 8,
      BUBBLE_RADIUS - 2,
      COLOR_HEX[this.currentColor]
    );
    bubble.setDepth(11);

    this.add
      .circle(this.config.width - 40, this.shooterY, BUBBLE_RADIUS - 4, COLOR_HEX[this.nextColor])
      .setStrokeStyle(1, 0xffffff, 0.3);
  }

  private drawAimPreview() {
    if (!this.ghostLine) return;
    this.ghostLine.clear();
    this.ghostLine.lineStyle(2, 0xffffff, 0.45);

    let x = this.shooterX;
    let y = this.shooterY - 20;
    const step = 8;
    const vx = Math.cos(this.aimAngle) * step;
    const vy = Math.sin(this.aimAngle) * step;
    const maxBounces = 3;
    let bounces = 0;

    this.ghostLine.beginPath();
    this.ghostLine.moveTo(x, y);

    while (y > GRID_OFFSET_Y && bounces <= maxBounces) {
      x += vx;
      y += vy;
      if (x < BUBBLE_RADIUS + 8 || x > this.config.width - BUBBLE_RADIUS - 8) {
        bounces += 1;
        this.ghostLine.lineTo(x, y);
      }
      if (y <= GRID_OFFSET_Y + ROWS * BUBBLE_RADIUS * 2) {
        this.ghostLine.lineTo(x, y);
      }
    }
    this.ghostLine.strokePath();

    const ghost = this.add.circle(x, y, BUBBLE_RADIUS - 6, COLOR_HEX[this.currentColor], 0.25);
    this.time.delayedCall(16, () => ghost.destroy());
  }

  private fireShot() {
    this.canShoot = false;
    this.callbacks.onShotFired?.();

    const projectile = this.add.circle(
      this.shooterX,
      this.shooterY - 20,
      BUBBLE_RADIUS - 2,
      COLOR_HEX[this.currentColor]
    );

    const target = this.resolveTargetCell();
    const duration = this.config.targetOutcome === "near_miss" ? 420 : 320;

    this.tweens.add({
      targets: projectile,
      x: target.x,
      y: target.y,
      duration,
      ease: "Quad.easeIn",
      onComplete: () => {
        projectile.destroy();
        this.resolveOutcome(target);
      },
    });
  }

  private resolveTargetCell(): { x: number; y: number; row: number; col: number } {
    const outcome = this.config.targetOutcome;
    if (outcome === "near_miss") {
      return { ...this.cellToWorld(3, 5), row: 3, col: 5 };
    }
  if (outcome === "win" || outcome === "jackpot") {
      return { ...this.cellToWorld(2, 5), row: 2, col: 5 };
    }
    return { ...this.cellToWorld(5, 3), row: 5, col: 3 };
  }

  private resolveOutcome(target: { x: number; y: number; row: number; col: number }) {
    if (this.shotResolved) return;
    this.shotResolved = true;

    const outcome = this.config.targetOutcome;

    if (outcome === "win" || outcome === "jackpot") {
      this.cameras.main.flash(200, 80, 255, 120);
      this.popCluster(target.row, target.col);
      const score = outcome === "jackpot" ? 5000 : 1200;
      this.callbacks.onOutcome(outcome, score * this.config.multiplier);
      return;
    }

    if (outcome === "near_miss") {
      this.cameras.main.shake(180, 0.012);
      this.callbacks.onNearMiss();
      this.add
        .text(this.config.width / 2, 120, "Tão perto!", {
          fontFamily: "system-ui",
          fontSize: "28px",
          color: "#ff6644",
        })
        .setOrigin(0.5)
        .setDepth(100);
      this.time.delayedCall(800, () => {
        this.callbacks.onOutcome("near_miss", 0);
      });
      return;
    }

    this.cameras.main.fade(200, 0, 0, 0, false, (_cam: Phaser.Cameras.Scene2D.Camera, progress: number) => {
      if (progress === 1) {
        this.cameras.main.resetFX();
      }
    });
    this.callbacks.onOutcome("loss", 0);
  }

  private makeBubbleSprite(x: number, y: number, kind: BubbleKind) {
    if (kind === "bomb") {
      const c = this.add.circle(x, y, BUBBLE_RADIUS, 0x111111, 1);
      c.setStrokeStyle(2, 0xffee55, 0.5);
      this.add.text(x, y, "💣", { fontSize: "16px" }).setOrigin(0.5);
      return c;
    }
    if (kind === "stone") {
      const c = this.add.circle(x, y, BUBBLE_RADIUS, 0x6b7280, 1);
      c.setStrokeStyle(2, 0xcccccc, 0.4);
      return c;
    }
    const color = kind as BubbleColor;
    const bubble = this.add.circle(x, y, BUBBLE_RADIUS, COLOR_HEX[color], 1);
    bubble.setStrokeStyle(2, 0xffffff, 0.22);
    return bubble;
  }

  private placeSpecial(row: number, col: number, kind: BubbleKind) {
    const cell = this.grid[row]?.[col];
    if (!cell) return;
    if ("destroy" in cell.sprite) cell.sprite.destroy();
    const { x, y } = this.cellToWorld(row, col);
    const sprite = this.makeBubbleSprite(x, y, kind);
    this.grid[row][col] = { kind, sprite };
  }

  private popCluster(row: number, col: number) {
    const cell = this.grid[row]?.[col];
    if (cell?.kind === "stone") return;
    if (cell?.kind === "bomb") {
      this.explodeBomb(row, col);
      return;
    }
    const neighbors = this.floodSameColor(row, col);
    neighbors.forEach(({ r, c }) => {
      const target = this.grid[r][c];
      if (!target || target.kind === "stone") return;
      this.tweens.add({
        targets: target.sprite,
        scale: 1.4,
        alpha: 0,
        duration: 220,
        onComplete: () => {
          if ("destroy" in target.sprite) target.sprite.destroy();
        },
      });
      this.grid[r][c] = null;
    });
  }

  private explodeBomb(row: number, col: number) {
    const radius = 1;
    for (let r = row - radius; r <= row + radius; r++) {
      for (let c = col - radius; c <= col + radius; c++) {
        const target = this.grid[r]?.[c];
        if (!target) continue;
        this.tweens.add({
          targets: target.sprite,
          scale: 1.5,
          alpha: 0,
          duration: 200,
          onComplete: () => {
            if ("destroy" in target.sprite) target.sprite.destroy();
          },
        });
        this.grid[r][c] = null;
      }
    }
    this.cameras.main.shake(120, 0.01);
  }

  private floodSameColor(startR: number, startC: number) {
    const start = this.grid[startR]?.[startC];
    if (!start) return [] as { r: number; c: number }[];

    const visited = new Set<string>();
    const queue: { r: number; c: number }[] = [{ r: startR, c: startC }];
    const matches: { r: number; c: number }[] = [];
    const targetKind = start.kind;
    if (targetKind === "bomb" || targetKind === "stone") return [];

    while (queue.length) {
      const { r, c } = queue.shift()!;
      const key = `${r},${c}`;
      if (visited.has(key)) continue;
      visited.add(key);
      const cell = this.grid[r]?.[c];
      if (!cell || cell.kind !== targetKind) continue;
      matches.push({ r, c });
      queue.push(
        { r: r - 1, c },
        { r: r + 1, c },
        { r, c: c - 1 },
        { r, c: c + 1 }
      );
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
    fps: { target: 60 },
  });
  game.scene.start("GameScene", { config, callbacks });
  return game;
}