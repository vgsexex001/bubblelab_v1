import { test, expect } from "@playwright/test";
import { mkdir } from "fs/promises";
import { join } from "path";

const routes = [
  { name: "landing", path: "/" },
  { name: "login", path: "/login" },
  { name: "signup", path: "/signup" },
  { name: "play", path: "/play" },
  { name: "game-tutorial", path: "/game?tutorial=1" },
] as const;

test.describe("capturas visuais", () => {
  for (const route of routes) {
    test(`${route.name}`, async ({ page }, testInfo) => {
      await page.goto(route.path, { waitUntil: "networkidle" });
      await page.waitForTimeout(route.path.includes("game") ? 1500 : 400);
      const outDir = join("tests/visual/output", testInfo.project.name);
      await mkdir(outDir, { recursive: true });
      const file = join(outDir, `${route.name}.png`);
      await page.screenshot({ path: file, fullPage: true });
      await expect(page.locator("body")).toBeVisible();
    });
  }
});