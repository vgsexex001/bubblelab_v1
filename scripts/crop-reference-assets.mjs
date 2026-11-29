#!/usr/bin/env node
/**
 * Recorta ROIs das referências (sem barra do Safari) para comparação pixel a pixel.
 */
import sharp from "sharp";
import { mkdirSync } from "fs";
import { join } from "path";

const SRC = "/home/ubuntu/.cursor/projects/agent/assets";
const OUT = "tests/visual/refs-cropped";
mkdirSync(OUT, { recursive: true });

/** left, top, width, height em pixels da imagem 1320×2868 */
const CROPS = {
  login: {
    file: "01a22811-4b14-77d5-a45d-264c8e4901b1.jpg",
    extract: { left: 72, top: 520, width: 1176, height: 1180 },
    width: 360,
  },
  signup: {
    file: "01a22811-4b34-797d-a44c-b7bc65b7bbdd.jpg",
    extract: { left: 72, top: 480, width: 1176, height: 1280 },
    width: 360,
  },
  play: {
    file: "01a22811-4c10-7e2a-a25d-23f44d34be47.jpg",
    extract: { left: 0, top: 200, width: 1320, height: 2100 },
    width: 390,
  },
  deposit: {
    file: "01a22811-4c37-736d-b502-ec273a11d6a7.jpg",
    extract: { left: 0, top: 900, width: 1320, height: 1400 },
    width: 390,
  },
};

for (const [name, cfg] of Object.entries(CROPS)) {
  const input = join(SRC, cfg.file);
  await sharp(input)
    .extract(cfg.extract)
    .resize(cfg.width)
    .png()
    .toFile(join(OUT, `${name}.png`));
  console.log("wrote", name);
}