import test from "node:test";
import assert from "node:assert/strict";
import { traceAim, firstBubbleHitOnPath } from "../../lib/engine/aimPhysics.ts";

test("mira ricocheteia nas paredes", () => {
  const { points } = traceAim(200, 500, -Math.PI / 2 + 0.8, 400, 50, 20);
  assert.ok(points.length > 4);
  const xs = points.map((p) => p.x);
  assert.ok(Math.min(...xs) >= 18);
  assert.ok(Math.max(...xs) <= 382);
});

test("detecta colisão com bolha no caminho", () => {
  const points = [
    { x: 100, y: 400 },
    { x: 150, y: 300 },
    { x: 200, y: 200 },
  ];
  const bubbles = [{ x: 160, y: 280, row: 2, col: 3 }];
  const hit = firstBubbleHitOnPath(points, bubbles, 18);
  assert.ok(hit);
  assert.equal(hit.col, 3);
});