import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { traceAim, clipPathAtFirstHit, pointAlong } from "../../lib/engine/aimPhysics.ts";
import {
  bombCells,
  chooseAttach,
  floodSameColor,
  floatingCells,
  inBounds,
} from "../../lib/engine/gridRules.mjs";

function emptyGrid() {
  return Array.from({ length: 8 }, (_, row) =>
    Array.from({ length: row % 2 === 0 ? 11 : 10 }, () => null)
  );
}

test("ricochete cai exatamente na parede e continua subindo", () => {
  const traced = traceAim(80, 300, -2.4, 400, 20, 16);
  const bounce = traced.points.find((point) => point.x === 16);
  assert.ok(bounce);
  assert.ok(bounce.y < 300);
  assert.ok(traced.end.y === 20);
  assert.ok(traced.points.every((point) => point.x >= 16 && point.x <= 384));
});

test("a trajetória prevista para no primeiro contato, não no teto", () => {
  const points = [
    { x: 100, y: 400 },
    { x: 100, y: 20 },
  ];
  const bubbles = [{ x: 100, y: 200, row: 3, col: 4 }];
  const clipped = clipPathAtFirstHit(points, bubbles, 18);
  assert.equal(clipped.hit.col, 4);
  assert.ok(clipped.impact.y > 180 && clipped.impact.y < 220);
  assert.ok(clipped.points.every((point) => point.y >= clipped.impact.y - 0.1));
});

test("o ponto ao longo do caminho respeita as extremidades", () => {
  const path = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
  ];
  assert.deepEqual(pointAlong(path, 0), { x: 0, y: 0 });
  assert.deepEqual(pointAlong(path, 1), { x: 10, y: 10 });
  const mid = pointAlong(path, 0.5);
  assert.ok(Math.abs(mid.x - 10) < 0.01);
  assert.ok(Math.abs(mid.y - 0) < 0.01);
});

test("só três ou mais da mesma cor combinam", () => {
  const grid = emptyGrid();
  grid[2][2] = "red";
  grid[2][3] = "red";
  assert.equal(floodSameColor(grid, 2, 2).length, 2);
  grid[2][4] = "red";
  assert.equal(floodSameColor(grid, 2, 2).length, 3);
  grid[2][5] = "blue";
  assert.equal(floodSameColor(grid, 2, 5).length, 1);
});

test("bomba e pedra não entram na combinação de cor", () => {
  const grid = emptyGrid();
  grid[1][1] = "bomb";
  grid[1][2] = "red";
  assert.equal(floodSameColor(grid, 1, 1).length, 0);
  grid[3][1] = "stone";
  assert.equal(floodSameColor(grid, 3, 1).length, 0);
});

test("bomba não destrói pedra e a pedra solta cai", () => {
  const grid = emptyGrid();
  grid[2][3] = "bomb";
  grid[2][4] = "stone";
  grid[2][2] = "red";
  grid[4][2] = "stone";
  const blown = bombCells(grid, 2, 3).map((cell) => cell.kind);
  assert.ok(blown.includes("bomb"));
  assert.ok(blown.includes("red"));
  assert.equal(blown.includes("stone"), false);
  const loose = floatingCells(grid);
  assert.ok(loose.some((cell) => cell.kind === "stone" && cell.r === 4));
});

test("a bolha gruda no vizinho mais próximo da aproximação, não do teto", () => {
  const grid = emptyGrid();
  grid[3][4] = "green";
  const center = (row, col) => ({ x: col * 20, y: row * 20 });
  const fromBelow = chooseAttach(grid, { row: 3, col: 4, x: 80, y: 60 }, 80, 120, 80, center);
  assert.equal(fromBelow.type, "place");
  assert.ok(fromBelow.y >= 60);
  const oddEdge = inBounds(1, 10);
  assert.equal(oddEdge, false);
});

test("treino retorna antes de liquidar a rodada", () => {
  const src = readFileSync("components/GameEngine.tsx", "utf8");
  const fn = src.slice(src.indexOf("const handleOutcome"), src.indexOf("if (roundLoading"));
  const guard = fn.indexOf("if (trainingMode) return;");
  const settle = fn.indexOf("resolveRound");
  assert.ok(guard !== -1 && settle !== -1 && guard < settle);
});
