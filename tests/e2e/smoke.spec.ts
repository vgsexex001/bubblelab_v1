import { test, expect } from "@playwright/test";

test.describe("smoke end-to-end", () => {
  test("landing carrega e navega para login", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("body")).toBeVisible();
    const login = page.getByRole("link", { name: /entrar|login/i }).first();
    if (await login.isVisible()) {
      await login.click();
      await expect(page).toHaveURL(/\/login/);
    } else {
      await page.goto("/login");
    }
    await expect(page.locator('[data-visual="compare-login"]')).toBeVisible();
  });

  test("play e treino abrem canvas do jogo", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/play", { waitUntil: "networkidle" });
    await expect(page.locator('[data-visual="compare-play"]')).toBeVisible();
    await page.goto("/game?tutorial=1", { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    await expect(page.locator("canvas").first()).toBeVisible();
  });

  test("deposito exibe modal PIX", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/deposit", { waitUntil: "networkidle" });
    await expect(page.locator('[data-visual="compare-deposit"]')).toBeVisible();
    await expect(page.getByRole("button", { name: /gerar qr code pix/i })).toBeVisible();
  });
});