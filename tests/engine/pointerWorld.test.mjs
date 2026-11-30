import test from "node:test";
import assert from "node:assert/strict";
import { traceAim } from "../../lib/engine/aimPhysics.ts";
import { aimAngleFromPoints, clientToWorld, renderScale, worldSize } from "../../lib/engine/pointerWorld.mjs";

test("o toque usa o retângulo visual, não a densidade", () => {
  const rect = { left: 20, top: 80, width: 300, height: 600 };
  const world = clientToWorld(20 + 75, 80 + 150, rect, 750, 1500);
  assert.ok(world);
  assert.ok(Math.abs(world.x - 187.5) < 0.01);
  assert.ok(Math.abs(world.y - 375) < 0.01);
});

test("um canvas esticado ainda aponta para a fração correta do mundo", () => {
  const rect = { left: 0, top: 100, width: 200, height: 400 };
  const world = clientToWorld(50, 300, rect, 900, 1800);
  assert.ok(Math.abs(world.x - 225) < 0.01);
  assert.ok(Math.abs(world.y - 900) < 0.01);
});

test("mira vertical, diagonal e lateral apontam para cima", () => {
  const vertical = aimAngleFromPoints(200, 500, 200, 200);
  const right = aimAngleFromPoints(200, 500, 320, 280);
  const left = aimAngleFromPoints(200, 500, 40, 320);
  assert.ok(Math.abs(vertical + Math.PI / 2) < 0.02);
  assert.ok(right < -0.22 && right > -Math.PI / 2);
  assert.ok(left < -Math.PI / 2 && left > -Math.PI + 0.2);
  assert.ok(Math.sin(vertical) < 0);
  assert.ok(Math.sin(right) < 0);
  assert.ok(Math.sin(left) < 0);
});

test("um toque abaixo do lançador não aponta a trajetória para baixo", () => {
  const angle = aimAngleFromPoints(200, 500, 200, 700);
  assert.ok(angle <= -0.22);
  assert.ok(Math.sin(angle) < 0);
});

test("mira lateral esquerda ricocheteia e segue para cima", () => {
  const angle = aimAngleFromPoints(200, 500, 30, 260);
  const { points } = traceAim(200, 480, angle, 400, 40, 16);
  assert.ok(points.some((point) => Math.abs(point.x - 16) < 1.5));
  assert.ok(points.some((point) => point.x > 80 && point.y < 220));
  assert.ok(points[1].y < points[0].y);
});

test("a escala não amplia o fundo além da arte", () => {
  const scale = renderScale(360, 3, 941);
  const world = worldSize(360, 640, scale);
  assert.ok(scale >= 2);
  assert.ok(world.w <= 941);
  assert.equal(renderScale(360, 1, 941), 1);
});
