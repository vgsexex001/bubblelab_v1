#!/usr/bin/env node
/**
 * Extrai artes das referências do produto (JPGs anexados) para WebP em public/assets.
 * Fonte autorizada: /home/ubuntu/.cursor/projects/agent/assets/
 */
import sharp from "sharp";
import { mkdirSync } from "fs";
import { join } from "path";

const SRC = "/home/ubuntu/.cursor/projects/agent/assets";

const EXPORTS = [
  {
    out: "public/assets/backgrounds/forest-auth.webp",
    from: "01a22811-4b14-77d5-a45d-264c8e4901b1.jpg",
    extract: { left: 0, top: 0, width: 1320, height: 1580 },
    resize: { width: 780 },
    quality: 90,
  },
  {
    out: "public/assets/backgrounds/play-scenery.webp",
    from: "01a22811-4c10-7e2a-a25d-23f44d34be47.jpg",
    extract: { left: 0, top: 2050, width: 1320, height: 818 },
    resize: { width: 780 },
    quality: 88,
  },
  {
    out: "public/assets/backgrounds/forest-arena.webp",
    from: "01a22811-4b78-7229-aed4-b4b29ac108b5.jpg",
    extract: { left: 0, top: 180, width: 1320, height: 1680 },
    resize: { width: 720 },
    quality: 88,
  },
  {
    out: "public/assets/ui/hero-play-banner.webp",
    from: "01a22811-4c10-7e2a-a25d-23f44d34be47.jpg",
    extract: { left: 40, top: 515, width: 1240, height: 300 },
    resize: { width: 720 },
    quality: 90,
  },
  {
    out: "public/assets/brand/logo-primary.webp",
    from: "01a22811-4c10-7e2a-a25d-23f44d34be47.jpg",
    extract: { left: 72, top: 268, width: 420, height: 130 },
    resize: { width: 280 },
    quality: 92,
  },
  {
    out: "public/assets/ui/deposit-banner.webp",
    from: "01a22811-4c37-736d-b502-ec273a11d6a7.jpg",
    extract: { left: 0, top: 280, width: 1320, height: 560 },
    resize: { width: 780 },
    quality: 90,
  },
];

mkdirSync(join("public/assets/backgrounds"), { recursive: true });
mkdirSync(join("public/assets/ui"), { recursive: true });
mkdirSync(join("public/assets/brand"), { recursive: true });

for (const item of EXPORTS) {
  const input = join(SRC, item.from);
  let pipeline = sharp(input).extract(item.extract);
  if (item.resize) pipeline = pipeline.resize(item.resize);
  await pipeline.webp({ quality: item.quality, effort: 4 }).toFile(item.out);
  const meta = await sharp(item.out).metadata();
  console.log(item.out, `${meta.width}x${meta.height}`);
}