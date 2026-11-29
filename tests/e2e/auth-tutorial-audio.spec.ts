import { test, expect } from "@playwright/test";

test.describe("fluxos Fase 13", () => {
  test("auth — formulários de login e cadastro", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/login", { waitUntil: "networkidle" });
    await expect(page.locator('[data-visual="compare-login"]')).toBeVisible();
    await expect(page.getByPlaceholder(/Telefone com DDD/i)).toBeVisible();
    await expect(page.getByPlaceholder(/Sua senha/i)).toBeVisible();
    await page.goto("/signup", { waitUntil: "networkidle" });
    await expect(page.locator('[data-visual="compare-signup"]')).toBeVisible();
    await expect(page.getByPlaceholder(/Seu nome/i)).toBeVisible();
  });

  test("tutorial — passos, canvas e áudio", async ({ page, context }) => {
    await context.addInitScript(() => localStorage.removeItem("bubblecash-tutorial"));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/game?tutorial=1", { waitUntil: "networkidle" });
    await expect(page.getByText(/Bem-vindo ao Bubble Cash/i)).toBeVisible({ timeout: 15000 });
    await expect(page.locator("canvas").first()).toBeVisible({ timeout: 15000 });

    const audioOk = await page.evaluate(async () => {
      const ogg = await fetch("/assets/audio/tutorial/welcome.ogg", { method: "HEAD" });
      const mp3 = await fetch("/assets/audio/tutorial/welcome.mp3", { method: "HEAD" });
      return ogg.ok || mp3.ok;
    });
    expect(audioOk).toBe(true);

    await page.getByRole("button", { name: /COMEÇAR TREINO/i }).click();
    await expect(page.getByText(/mirar/i)).toBeVisible();
    await page.getByRole("button", { name: /Entendi, continuar/i }).click();

    const sfxOk = await page.evaluate(async () => {
      const r = await fetch("/assets/audio/sfx/shoot.ogg", { method: "HEAD" });
      return r.ok;
    });
    expect(sfxOk).toBe(true);
  });

  test("depósito — transparência PIX", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/deposit", { waitUntil: "networkidle" });
    await expect(page.getByText(/confirmação real do pagamento/i)).toBeVisible();
    await expect(page.locator('[data-visual="compare-deposit"]')).toBeVisible();
  });
});