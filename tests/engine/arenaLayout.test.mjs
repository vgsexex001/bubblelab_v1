import test from "node:test";
import assert from "node:assert/strict";
import { canvasSizeForArena, layoutArena, ARENA_SOURCE } from "../../lib/engine/arenaLayout.mjs";

test("o canvas da arena não deixa faixa lateral quando cabe no celular", () => {
  for (const width of [320, 360, 375, 390, 402, 430]) {
    const slotH = Math.max(340, 780 - 220);
    const size = canvasSizeForArena(width - 8, slotH);
    const layout = layoutArena(size.w, size.h);
    assert.ok(layout.sideGap <= 1, `${width}px faixa ${layout.sideGap}`);
    assert.ok(layout.gridRight <= layout.playRight + 0.5, `${width}px bolha fora da moldura`);
    assert.ok(layout.shooterY > layout.gridBottom + layout.radius, `${width}px lançador sobre a grade`);
    assert.ok(layout.nextX > layout.shooterX, `${width}px próxima bolha à esquerda do lançador`);
  }
});

test("a proporção do canvas segue a arte", () => {
  const size = canvasSizeForArena(390, 700);
  const aspect = size.w / size.h;
  const art = ARENA_SOURCE.width / ARENA_SOURCE.height;
  assert.ok(Math.abs(aspect - art) < 0.01);
});
