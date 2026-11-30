#!/usr/bin/env node
/** Ilustrações originais: bolhas, fundo e sprite do guia (fundo transparente). */
import sharp from "sharp";
import { writeFileSync, mkdirSync } from "fs";

mkdirSync("public/assets/game", { recursive: true });
mkdirSync("public/assets/characters", { recursive: true });
mkdirSync("public/assets/ui", { recursive: true });
mkdirSync("public/assets/backgrounds", { recursive: true });

const BUBBLES = {
  red: ["#ffe4ea", "#ff4d6d", "#9f1239"],
  green: ["#d9ffe8", "#34d399", "#065f46"],
  blue: ["#e0f2fe", "#38bdf8", "#1e3a8a"],
  yellow: ["#fff7cc", "#facc15", "#a16207"],
  purple: ["#f3e8ff", "#a78bfa", "#5b21b6"],
  orange: ["#ffedd5", "#fb923c", "#9a3412"],
};

function bubbleSvg(name, [hi, mid, lo], extra = "") {
  const id = `b-${name}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <defs>
    <radialGradient id="${id}" cx="36%" cy="32%" r="68%">
      <stop offset="0%" stop-color="${hi}"/>
      <stop offset="42%" stop-color="${mid}"/>
      <stop offset="100%" stop-color="${lo}"/>
    </radialGradient>
    <radialGradient id="${id}-shine" cx="32%" cy="28%" r="28%">
      <stop offset="0%" stop-color="#fff" stop-opacity=".95"/>
      <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="128" cy="132" r="108" fill="#000" opacity=".28"/>
  <circle cx="128" cy="124" r="108" fill="url(#${id})"/>
  <ellipse cx="92" cy="78" rx="36" ry="22" fill="url(#${id}-shine)"/>
  <circle cx="128" cy="124" r="108" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4"/>
  ${extra}
</svg>`;
}

for (const [name, colors] of Object.entries(BUBBLES)) {
  writeFileSync(`public/assets/game/bubble-${name}.svg`, bubbleSvg(name, colors));
}

writeFileSync(
  "public/assets/game/bubble-bomb.svg",
  bubbleSvg("bomb", ["#ffe4e6", "#fb7185", "#1f2937"], `<circle cx="128" cy="124" r="28" fill="#111"/><rect x="148" y="70" width="10" height="36" rx="4" fill="#fbbf24"/><circle cx="153" cy="64" r="8" fill="#f97316"/>`)
);
writeFileSync(
  "public/assets/game/bubble-stone.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <defs>
    <radialGradient id="stone" cx="40%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#e7e5e4"/>
      <stop offset="55%" stop-color="#78716c"/>
      <stop offset="100%" stop-color="#292524"/>
    </radialGradient>
  </defs>
  <ellipse cx="128" cy="150" rx="100" ry="28" fill="#000" opacity=".3"/>
  <path d="M48 140c8-48 40-72 80-72s76 28 84 72c6 36-24 64-84 64s-90-28-80-64z" fill="url(#stone)"/>
  <path d="M78 118c18-8 30 6 48 2" fill="none" stroke="#44403c" stroke-width="6" stroke-linecap="round"/>
  <ellipse cx="96" cy="100" rx="22" ry="12" fill="#fff" opacity=".35"/>
</svg>`
);

function companionFrame(i) {
  const bob = [0, -6, -2, 4][i];
  const wand = [-18, -8, 6, -12][i];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="200" viewBox="0 0 160 200">
  <g transform="translate(0 ${bob})">
    <ellipse cx="80" cy="178" rx="36" ry="8" fill="#000" opacity=".25"/>
    <path d="M48 92c0-36 16-58 32-58s32 22 32 58v46H48V92z" fill="#5b21b6"/>
    <path d="M52 86c8-40 48-48 56-8 4 18-8 28-28 30-22 2-32-8-28-22z" fill="#7c3aed"/>
    <circle cx="80" cy="78" r="22" fill="#fde68a"/>
    <circle cx="72" cy="76" r="3" fill="#1e1b4b"/>
    <circle cx="88" cy="76" r="3" fill="#1e1b4b"/>
    <path d="M74 86c4 4 10 4 14 0" fill="none" stroke="#9a3412" stroke-width="2" stroke-linecap="round"/>
    <path d="M58 70c8-22 36-24 48-4" fill="none" stroke="#4c1d95" stroke-width="8" stroke-linecap="round"/>
    <g transform="rotate(${wand} 112 110)">
      <rect x="108" y="96" width="8" height="46" rx="3" fill="#fbbf24"/>
      <circle cx="112" cy="92" r="8" fill="#f472b6"/>
    </g>
  </g>
</svg>`;
}

const frames = await Promise.all(
  [0, 1, 2, 3].map((i) => sharp(Buffer.from(companionFrame(i))).png().toBuffer())
);
await sharp({
  create: { width: 640, height: 200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
})
  .composite(frames.map((input, i) => ({ input, left: i * 160, top: 0 })))
  .png()
  .toFile("public/assets/characters/companion-sheet.png");

const forest = `<svg xmlns="http://www.w3.org/2000/svg" width="780" height="1400" viewBox="0 0 780 1400">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3b1d7a"/>
      <stop offset="45%" stop-color="#1a0b3a"/>
      <stop offset="100%" stop-color="#07040f"/>
    </linearGradient>
  </defs>
  <rect width="780" height="1400" fill="url(#sky)"/>
  <circle cx="620" cy="160" r="46" fill="#fde68a" opacity=".85"/>
  <circle cx="638" cy="148" r="40" fill="#3b1d7a"/>
  <g fill="#14081f">
    <path d="M0 420l80-180 70 120 90-200 80 160 100-220 90 180 70-120 90 140 110-200v980H0z"/>
  </g>
  <g fill="#2e1064" opacity=".9">
    <ellipse cx="90" cy="980" rx="70" ry="18"/>
    <rect x="78" y="860" width="24" height="120" rx="8"/>
    <ellipse cx="640" cy="1040" rx="80" ry="20"/>
    <rect x="628" y="900" width="28" height="140" rx="10"/>
  </g>
  <g fill="#4c1d95" opacity=".55">
    <circle cx="120" cy="280" r="18"/><circle cx="200" cy="360" r="10"/><circle cx="540" cy="240" r="14"/><circle cx="300" cy="180" r="8"/>
  </g>
  <path d="M0 1180c120-40 200 20 320-10s180 30 260-20 140 10 200 20v230H0z" fill="#1c0a28"/>
</svg>`;
writeFileSync("public/assets/backgrounds/night-forest.svg", forest);

const hero = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="360" viewBox="0 0 800 360">
  <defs>
    <linearGradient id="h" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#4c1d95"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect width="800" height="360" rx="28" fill="url(#h)"/>
  <circle cx="140" cy="180" r="54" fill="#fb7185"/><circle cx="150" cy="160" r="16" fill="#fff" opacity=".45"/>
  <circle cx="250" cy="120" r="40" fill="#34d399"/><circle cx="258" cy="108" r="12" fill="#fff" opacity=".4"/>
  <circle cx="230" cy="230" r="36" fill="#38bdf8"/><circle cx="238" cy="218" r="10" fill="#fff" opacity=".4"/>
  <circle cx="520" cy="160" r="48" fill="#facc15"/><circle cx="530" cy="146" r="14" fill="#fff" opacity=".45"/>
  <circle cx="620" cy="210" r="34" fill="#a78bfa"/><circle cx="628" cy="198" r="10" fill="#fff" opacity=".4"/>
  <path d="M80 300c80-30 140 10 220-8s150 16 240-12 120 8 180 16v64H80z" fill="#1e1038" opacity=".8"/>
</svg>`;
writeFileSync("public/assets/ui/play-hero.svg", hero);
writeFileSync("public/assets/ui/welcome-banner.svg", hero.replace('width="800" height="360"', 'width="800" height="280"'));

const deposit = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="280" viewBox="0 0 800 280">
  <rect width="800" height="280" fill="#1a1038"/>
  <circle cx="160" cy="90" r="28" fill="#fde68a" opacity=".8"/>
  <path d="M0 150l90-70 60 40 80-90 70 70 100-110 80 80 90-60 90 70 140-90v190H0z" fill="#12081f"/>
  <ellipse cx="560" cy="200" rx="70" ry="28" fill="#4c1d95"/>
  <path d="M510 200c10-40 90-40 100 0" fill="#6d28d9"/>
  <circle cx="500" cy="150" r="16" fill="#34d399"/><circle cx="620" cy="140" r="14" fill="#fb7185"/><circle cx="570" cy="120" r="12" fill="#38bdf8"/>
</svg>`;
writeFileSync("public/assets/ui/deposit-scene.svg", deposit);
console.log("original art written");