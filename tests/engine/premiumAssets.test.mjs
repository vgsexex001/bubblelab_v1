import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sharp from "sharp";

function pngInfo(path) {
  const buf = readFileSync(path);
  assert.equal(buf.toString("ascii", 1, 4), "PNG");
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    colorType: buf[25],
  };
}

test("logotipo, mascote e bolhas preservam transparência", () => {
  for (const file of [
    "public/assets/brand/logo-bubble-cash.png",
    "public/assets/characters/mascot-wizard.png",
    "public/assets/game/bubbles-spritesheet.png",
    "public/assets/game/bubble-red.png",
    "public/assets/game/bubble-bomb.png",
    "public/assets/game/bubble-stone.png",
  ]) {
    const info = pngInfo(file);
    assert.equal(info.colorType, 6, `${file} sem canal alfa`);
    assert.ok(info.width > 32 && info.height > 32);
  }
});

test("as dez bolhas existem e a bomba inclui o pavio", () => {
  const names = ["red", "yellow", "blue", "green", "pink", "purple", "cyan", "orange", "bomb", "stone"];
  for (const name of names) {
    const info = pngInfo(`public/assets/game/bubble-${name}.png`);
    assert.equal(info.width, 256, name);
    assert.equal(info.colorType, 6, name);
  }
  const bomb = pngInfo("public/assets/game/bubble-bomb.png");
  assert.ok(bomb.height > bomb.width);
});

test("cenários e banners premium estão em WebP", () => {
  for (const file of [
    "public/assets/ui/hero-main.webp",
    "public/assets/ui/tutorial-banner.webp",
    "public/assets/backgrounds/background-main.webp",
    "public/assets/backgrounds/background-arena.webp",
  ]) {
    const buf = readFileSync(file);
    assert.equal(buf.toString("ascii", 0, 4), "RIFF", file);
    assert.equal(buf.toString("ascii", 8, 12), "WEBP", file);
    assert.ok(buf.length > 20_000, file);
  }
});

test("recortes de bolha, mascote e logotipo têm transparência nas bordas", async () => {
  for (const file of [
    "public/assets/game/bubble-red.png",
    "public/assets/game/bubble-bomb.png",
    "public/assets/game/bubble-stone.png",
    "public/assets/characters/mascot-wizard.png",
    "public/assets/brand/logo-bubble-cash.png",
  ]) {
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const alpha = (x, y) => data[(y * info.width + x) * info.channels + 3];
    assert.equal(alpha(0, 0), 0, `${file} canto opaco`);
    assert.equal(alpha(info.width - 1, info.height - 1), 0, `${file} canto opaco`);
    const mid = alpha(Math.floor(info.width / 2), Math.floor(info.height / 2));
    assert.ok(mid > 200, `${file} centro vazado (${mid})`);
  }
});
