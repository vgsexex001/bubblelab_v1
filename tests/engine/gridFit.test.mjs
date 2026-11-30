import test from "node:test";
import assert from "node:assert/strict";
import { bubbleRadiusFor, gridRightEdge } from "../../lib/engine/gridFit.mjs";

test("a grade cabe na largura do iPhone sem cortar a última bolha", () => {
  for (const width of [320, 360, 390, 402, 430]) {
    const radius = bubbleRadiusFor(width, 700);
    assert.ok(gridRightEdge(radius) <= width, `${width}px corta em ${gridRightEdge(radius)}`);
  }
});

test("a grade também cabe quando a altura útil é baixa", () => {
  const radius = bubbleRadiusFor(390, 460);
  const bottom = 52 + 7 * radius * 1.75;
  assert.ok(bottom < 460 - 100);
});