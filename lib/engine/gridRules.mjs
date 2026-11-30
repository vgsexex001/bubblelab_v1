/** Regras da grade, sem Phaser e sem efeito no saldo. */

export const GRID_ROWS = 8;
export const GRID_COLS = 11;

export function colCount(row) {
  return row % 2 === 0 ? GRID_COLS : GRID_COLS - 1;
}

export function inBounds(row, col) {
  return row >= 0 && row < GRID_ROWS && col >= 0 && col < colCount(row);
}

export function hexNeighbors(row, col) {
  const even = row % 2 === 0;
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
    .map(([dr, dc]) => ({ r: row + dr, c: col + dc }))
    .filter(({ r, c }) => inBounds(r, c));
}

export function floodSameColor(grid, startR, startC) {
  const target = grid[startR]?.[startC];
  if (!target || target === "bomb" || target === "stone") return [];
  const visited = new Set();
  const queue = [{ r: startR, c: startC }];
  const matches = [];
  while (queue.length) {
    const { r, c } = queue.shift();
    const key = `${r},${c}`;
    if (visited.has(key)) continue;
    visited.add(key);
    if (grid[r]?.[c] !== target) continue;
    matches.push({ r, c });
    hexNeighbors(r, c).forEach((n) => queue.push(n));
  }
  return matches;
}

export function floatingCells(grid) {
  const anchored = new Set();
  const queue = [];
  for (let c = 0; c < colCount(0); c++) {
    if (grid[0][c]) queue.push({ r: 0, c });
  }
  while (queue.length) {
    const { r, c } = queue.shift();
    const key = `${r},${c}`;
    if (anchored.has(key) || !grid[r]?.[c]) continue;
    anchored.add(key);
    hexNeighbors(r, c).forEach((n) => queue.push(n));
  }
  const loose = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < colCount(r); c++) {
      if (!grid[r][c]) continue;
      if (!anchored.has(`${r},${c}`)) loose.push({ r, c, kind: grid[r][c] });
    }
  }
  return loose;
}

export function bombCells(grid, row, col) {
  const cells = [];
  for (let r = row - 1; r <= row + 1; r++) {
    for (let c = col - 1; c <= col + 1; c++) {
      if (!inBounds(r, c)) continue;
      const kind = grid[r]?.[c];
      if (!kind || kind === "stone") continue;
      cells.push({ r, c, kind });
    }
  }
  return cells;
}

export function chooseAttach(grid, hit, approachX, approachY, endX, cellCenter) {
  if (hit && grid[hit.row]?.[hit.col] === "bomb") {
    return { type: "bomb", row: hit.row, col: hit.col, x: hit.x, y: hit.y };
  }
  if (hit) {
    let best = null;
    for (const n of hexNeighbors(hit.row, hit.col)) {
      if (grid[n.r]?.[n.c]) continue;
      const w = cellCenter(n.r, n.c);
      const d = (w.x - approachX) ** 2 + (w.y - approachY) ** 2;
      if (!best || d < best.d) best = { type: "place", row: n.r, col: n.c, x: w.x, y: w.y, d };
    }
    if (best) return best;
  }
  let bestCol = 0;
  let bestD = Infinity;
  for (let c = 0; c < colCount(0); c++) {
    if (grid[0]?.[c]) continue;
    const w = cellCenter(0, c);
    const d = Math.abs(w.x - endX);
    if (d < bestD) {
      bestD = d;
      bestCol = c;
    }
  }
  const w = cellCenter(0, bestCol);
  return { type: "place", row: 0, col: bestCol, x: w.x, y: w.y };
}
