#!/usr/bin/env node
/**
 * Recorta ROIs das referências por largura mobile (360, 390, 430).
 */
import sharp from "sharp";
import { mkdirSync } from "fs";
import { join } from "path";

const SRC = "/home/ubuntu/.cursor/projects/agent/assets";
const WIDTHS = [360, 390, 430];

const CROPS = {
  login: {
    file: "01a22811-4b14-77d5-a45d-264c8e4901b1.jpg",
    extract: { left: 72, top: 520, width: 1176, height: 1180 },
  },
  signup: {
    file: "01a22811-4b34-797d-a44c-b7bc65b7bbdd.jpg",
    extract: { left: 72, top: 480, width: 1176, height: 1280 },
  },
  play: {
    file: "01a22811-4c10-7e2a-a25d-23f44d34be47.jpg",
    extract: { left: 0, top: 200, width: 1320, height: 2100 },
  },
  deposit: {
    file: "01a22811-4c37-736d-b502-ec273a11d6a7.jpg",
    extract: { left: 0, top: 900, width: 1320, height: 1400 },
  },
};

for (const w of WIDTHS) {
  const outDir = join("tests/visual/refs-cropped", String(w));
  mkdirSync(outDir, { recursive: true });
  for (const [name, cfg] of Object.entries(CROPS)) {
    const input = join(SRC, cfg.file);
    await sharp(input).extract(cfg.extract).resize(w).png().toFile(join(outDir, `${name}.png`));
    console.log("wrote", w, name);
  }
}

// Legado (raiz) — 390 para documentação
mkdirSync("tests/visual/refs-cropped", { recursive: true });
for (const [name, cfg] of Object.entries(CROPS)) {
  await sharp(join(SRC, cfg.file))
    .extract(cfg.extract)
    .resize(390)
    .png()
    .toFile(join("tests/visual/refs-cropped", `${name}.png`));
}