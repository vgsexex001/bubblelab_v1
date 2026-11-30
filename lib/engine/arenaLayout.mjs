/** Encaixe da arena premium sem esticar a arte (941×1672). */

export const ARENA_SOURCE = { width: 941, height: 1672 };

/** Frações medidas nos anéis e na moldura da arte. */
export const ARENA_MARKS = {
  playLeft: 0.09,
  playRight: 0.91,
  playTop: 0.158,
  playBottom: 0.68,
  shooterX: 0.5,
  shooterY: 0.836,
  nextX: 0.763,
  nextY: 0.837,
  mascotX: 0.17,
};

const COLS = 11;
const ROWS = 8;

export function canvasSizeForArena(maxW, maxH) {
  const aspect = ARENA_SOURCE.width / ARENA_SOURCE.height;
  const widthLimit = Math.max(260, Math.floor(maxW));
  const heightLimit = Math.max(320, Math.floor(maxH));
  let w = widthLimit;
  let h = Math.round(w / aspect);
  if (h > heightLimit) {
    h = heightLimit;
    w = Math.round(h * aspect);
  }
  return { w, h };
}

export function layoutArena(width, height, sourceWidth = ARENA_SOURCE.width, sourceHeight = ARENA_SOURCE.height) {
  const scale = Math.min(width / sourceWidth, height / sourceHeight);
  const dispW = sourceWidth * scale;
  const dispH = sourceHeight * scale;
  const left = (width - dispW) / 2;
  const top = (height - dispH) / 2;
  const fx = (n) => left + dispW * n;
  const fy = (n) => top + dispH * n;
  const playLeft = fx(ARENA_MARKS.playLeft);
  const playRight = fx(ARENA_MARKS.playRight);
  const playTop = fy(ARENA_MARKS.playTop);
  const playBottom = fy(ARENA_MARKS.playBottom);
  const gridW = playRight - playLeft;
  const gridH = playBottom - playTop;
  const byWidth = Math.floor(gridW / (COLS * 2));
  const byHeight = Math.floor(gridH / (ROWS * 1.75));
  const radius = Math.max(10, Math.min(byWidth, byHeight));
  const gridRight = playLeft + COLS * 2 * radius;
  const gridBottom = playTop + radius + (ROWS - 1) * radius * 1.75 + radius;
  return {
    scale,
    left,
    top,
    sideGap: left,
    playLeft,
    playRight,
    playTop,
    playBottom,
    shooterX: fx(ARENA_MARKS.shooterX),
    shooterY: fy(ARENA_MARKS.shooterY),
    nextX: fx(ARENA_MARKS.nextX),
    nextY: fy(ARENA_MARKS.nextY),
    mascotX: fx(ARENA_MARKS.mascotX),
    radius,
    gridRight,
    gridBottom,
  };
}
