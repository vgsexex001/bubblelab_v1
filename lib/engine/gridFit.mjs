/** Raio da bolha para a grade caber inteira na arena. */
export const GRID_PAD = 10;
export const GRID_COLS = 11;
export const GRID_ROWS = 8;

export function bubbleRadiusFor(width, height) {
  const byWidth = Math.floor((width - GRID_PAD * 2) / (GRID_COLS * 2));
  const byHeight = Math.floor((height - 52 - 128) / (GRID_ROWS * 1.75));
  return Math.max(11, Math.min(byWidth, byHeight));
}

/** Borda direita da última bolha da fileira par. */
export function gridRightEdge(radius) {
  const lastCol = GRID_COLS - 1;
  const x = radius + lastCol * radius * 2 + GRID_PAD;
  return x + radius;
}