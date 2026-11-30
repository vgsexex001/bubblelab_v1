import { test, expect } from "@playwright/test";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { join } from "path";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import sharp from "sharp";

const CROP_ROOT = join("tests/visual/refs-cropped");

/** Comparação ROI — sem chrome do navegador; refs em tests/visual/refs-cropped */
const cases = [
  { name: "login", route: "/login", selector: '[data-visual="compare-login"]' },
  { name: "signup", route: "/signup", selector: '[data-visual="compare-signup"]' },
  { name: "play", route: "/play", selector: '[data-visual="compare-play"]' },
  { name: "deposit", route: "/deposit", selector: '[data-visual="compare-deposit"]' },
] as const;

const MOBILE_ONLY = new Set(["360", "390", "430"]);
const MISMATCH_LIMIT = 0.05;

async function loadPngBuffer(buf: Buffer): Promise<PNG> {
  return PNG.sync.read(buf);
}

test.describe("comparação visual ROI (pixelmatch)", () => {
  for (const c of cases) {
    test(`${c.name} vs referência recortada`, async ({ page }, testInfo) => {
      test.setTimeout(90_000);
      if (!MOBILE_ONLY.has(testInfo.project.name)) {
        test.skip(true, "ROI comparado apenas em viewports mobile");
      }

      await page.goto(c.route, { waitUntil: "networkidle" });
      if (c.name === "play") {
        await page.evaluate(() => document.fonts.ready);
      }
      await page.waitForTimeout(c.name === "deposit" ? 900 : 500);

      const refPath = join(CROP_ROOT, testInfo.project.name, `${c.name}.png`);
      test.skip(!existsSync(refPath), `Referência recortada ausente: ${refPath}`);

      const refMeta = await sharp(refPath).metadata();
      const refW = refMeta.width ?? 360;
      const refH = refMeta.height ?? 360;

      const target = page.locator(c.selector);
      await expect(target).toBeVisible({ timeout: 15_000 });

      const shot = await target.screenshot({ animations: "disabled" });
      const curMeta = await sharp(shot).metadata();
      const curH = curMeta.height ?? refH;
      /** Alinha pelo topo quando a ROI do app é mais alta que o recorte da referência */
      const compareH = Math.min(refH, curH);

      const resizedRef = await sharp(refPath)
        .resize(refW, refH, { fit: "fill" })
        .extract({ left: 0, top: 0, width: refW, height: compareH })
        .png()
        .toBuffer();
      const resizedCurrent = await sharp(shot)
        .resize(refW, curH, { fit: "fill" })
        .extract({ left: 0, top: 0, width: refW, height: compareH })
        .png()
        .toBuffer();

      const imgRef = await loadPngBuffer(resizedRef);
      const imgCur = await loadPngBuffer(resizedCurrent);
      const diff = new PNG({ width: refW, height: compareH });

      const mismatch = pixelmatch(imgRef.data, imgCur.data, diff.data, refW, compareH, {
        threshold: 0.18,
        includeAA: true,
      });

      const ratio = mismatch / (refW * compareH);
      const outDir = join("tests/visual/diff", testInfo.project.name);
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, `${c.name}-current.png`), resizedCurrent);
      writeFileSync(join(outDir, `${c.name}-ref.png`), resizedRef);
      writeFileSync(join(outDir, `${c.name}-diff.png`), PNG.sync.write(diff));
      writeFileSync(
        join(outDir, `${c.name}-report.json`),
        JSON.stringify(
          {
            mismatchPixels: mismatch,
            mismatchRatio: ratio,
            mode: "roi-cropped",
            refSize: { refW, refH, compareH },
            limit: MISMATCH_LIMIT,
          },
          null,
          2
        )
      );

      test.info().annotations.push({
        type: "mismatch",
        description: `${(ratio * 100).toFixed(2)}% (${mismatch} px) — ROI — diff em tests/visual/diff/${testInfo.project.name}`,
      });

      expect(ratio).toBeLessThan(MISMATCH_LIMIT);
    });
  }
});