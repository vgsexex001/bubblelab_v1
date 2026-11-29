#!/usr/bin/env node
import sharp from "sharp";
import { readdirSync, statSync } from "fs";
import { join, extname, basename } from "path";

const ROOT = "public/assets";
const IMAGES = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(jpg|jpeg|png)$/i.test(name)) IMAGES.push(p);
  }
}

walk(ROOT);

for (const file of IMAGES) {
  const out = join(
    file.slice(0, -extname(file).length) + ".webp"
  );
  await sharp(file)
    .webp({ quality: 86, effort: 4 })
    .toFile(out);
  console.log(basename(out));
}

console.log(`Converted ${IMAGES.length} raster assets to WebP`);