import { test, expect } from "@playwright/test";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { join } from "path";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import sharp from "sharp";

const REF_DIR = "/home/ubuntu/.cursor/projects/agent/assets";

const cases = [
  { name: "login", route: "/login", ref: "01a22811-4b14-77d5-a45d-264c8e4901b1.jpg" },
  { name: "signup", route: "/signup", ref: "01a22811-4b34-797d-a44c-b7bc65b7bbdd.jpg" },
  { name: "play", route: "/play", ref: "01a22811-4c10-7e2a-a25d-23f44d34be47.jpg" },
  { name: "deposit", route: "/deposit", ref: "01a22811-4c37-736d-b502-ec273a11d6a7.jpg" },
] as const;

const VIEW_W = 390;
const VIEW_H = 844;

async function loadPngBuffer(buf: Buffer): Promise<PNG> {
  return PNG.sync.read(buf);
}

test.describe("comparação visual (pixelmatch)", () => {
  for (const c of cases) {
    test(`${c.name} vs referência`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width: VIEW_W, height: VIEW_H });
      await page.goto(c.route, { waitUntil: "networkidle" });
      await page.waitForTimeout(500);

      const shot = await page.screenshot({ fullPage: false });
      const refPath = join(REF_DIR, c.ref);
      test.skip(!existsSync(refPath), `Referência ausente: ${c.ref}`);

      const resizedRef = await sharp(refPath)
        .resize(VIEW_W, VIEW_H, { fit: "cover", position: "centre" })
        .png()
        .toBuffer();
      const resizedCurrent = await sharp(shot).resize(VIEW_W, VIEW_H).png().toBuffer();

      const imgRef = await loadPngBuffer(resizedRef);
      const imgCur = await loadPngBuffer(resizedCurrent);
      const diff = new PNG({ width: VIEW_W, height: VIEW_H });

      const mismatch = pixelmatch(imgRef.data, imgCur.data, diff.data, VIEW_W, VIEW_H, {
        threshold: 0.22,
        includeAA: true,
      });

      const ratio = mismatch / (VIEW_W * VIEW_H);
      const outDir = join("tests/visual/diff", String(test.info().project.name));
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, `${c.name}-current.png`), resizedCurrent);
      writeFileSync(join(outDir, `${c.name}-ref.png`), resizedRef);
      writeFileSync(join(outDir, `${c.name}-diff.png`), PNG.sync.write(diff));
      writeFileSync(
        join(outDir, `${c.name}-report.json`),
        JSON.stringify({ mismatchPixels: mismatch, mismatchRatio: ratio, viewport: { VIEW_W, VIEW_H } }, null, 2)
      );

      test.info().annotations.push({
        type: "mismatch",
        description: `${(ratio * 100).toFixed(1)}% (${mismatch} px) — diff em tests/visual/diff`,
      });
      expect(ratio).toBeLessThan(0.68);
    });
  }
});