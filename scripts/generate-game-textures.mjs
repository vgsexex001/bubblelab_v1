#!/usr/bin/env node
/**
 * Gera PNGs de bolhas 3D, bomba e pedra para o Phaser.
 */
import { writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dir = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dir, "../public/assets/game");
mkdirSync(outDir, { recursive: true });

const SIZE = 72;

const COLORS = {
  red: ["#ff4d6d", "#c9184a"],
  green: ["#4ade80", "#15803d"],
  blue: ["#60a5fa", "#1d4ed8"],
  yellow: ["#fde047", "#ca8a04"],
  purple: ["#c084fc", "#7e22ce"],
  orange: ["#fb923c", "#c2410c"],
};

function bubbleSvg([light, dark], label) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <radialGradient id="g" cx="35%" cy="30%" r="65%">
      <stop offset="0%" stop-color="${light}" stop-opacity="1"/>
      <stop offset="55%" stop-color="${dark}" stop-opacity="1"/>
      <stop offset="100%" stop-color="#0a0512" stop-opacity=".85"/>
    </radialGradient>
    <radialGradient id="shine" cx="30%" cy="25%" r="35%">
      <stop offset="0%" stop-color="#fff" stop-opacity=".95"/>
      <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE / 2 - 2}" fill="url(#g)"/>
  <ellipse cx="${SIZE * 0.34}" cy="${SIZE * 0.28}" rx="10" ry="7" fill="url(#shine)"/>
  <circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE / 2 - 2}" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="1.5"/>
  ${label ? `<text x="50%" y="54%" text-anchor="middle" font-size="18" fill="#fff" fill-opacity=".35" font-family="sans-serif">${label}</text>` : ""}
</svg>`;
}

const bombSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <radialGradient id="b" cx="40%" cy="35%" r="60%">
      <stop offset="0%" stop-color="#4b5563"/><stop offset="100%" stop-color="#111"/>
    </radialGradient>
  </defs>
  <circle cx="${SIZE / 2}" cy="${SIZE / 2 + 4}" r="${SIZE / 2 - 6}" fill="url(#b)"/>
  <path d="M36 14 Q44 6 52 12" stroke="#fde047" stroke-width="3" fill="none"/>
  <circle cx="52" cy="10" r="5" fill="#f97316"/>
  <circle cx="36" cy="40" r="10" fill="#fef08a" opacity=".35"/>
</svg>`;

const stoneSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <pattern id="crack" width="8" height="8" patternUnits="userSpaceOnUse">
      <path d="M0 8 L8 0" stroke="#9ca3af" stroke-width=".5" opacity=".4"/>
    </pattern>
  </defs>
  <circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE / 2 - 3}" fill="#6b7280"/>
  <circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE / 2 - 3}" fill="url(#crack)"/>
  <ellipse cx="${SIZE * 0.35}" cy="${SIZE * 0.32}" rx="8" ry="5" fill="#fff" fill-opacity=".12"/>
</svg>`;

for (const [name, grad] of Object.entries(COLORS)) {
  writeFileSync(join(outDir, `bubble-${name}.svg`), bubbleSvg(grad));
}

writeFileSync(join(outDir, "bubble-bomb.svg"), bombSvg);
writeFileSync(join(outDir, "bubble-stone.svg"), stoneSvg);

console.log("SVG textures written to", outDir);