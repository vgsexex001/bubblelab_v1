import { test, expect } from "@playwright/test";

test("tutorial — etapas e aviso de treino", async ({ page, context }) => {
  await context.addInitScript(() => {
    localStorage.removeItem("bubblecash-tutorial");
  });
  await page.goto("/game?tutorial=1", { waitUntil: "networkidle" });
  await expect(page.getByText(/Bem-vindo ao Bubble Cash/i)).toBeVisible({ timeout: 12000 });
  await expect(page.getByText(/pontuação simulada/i)).toBeVisible();

  await page.getByRole("button", { name: /COMEÇAR TREINO/i }).click();
  await expect(page.getByText(/arraste para mirar/i)).toBeVisible();

  await page.getByRole("button", { name: /Entendi, continuar/i }).click();
  await expect(page.getByText(/barra é a sua meta/i)).toBeVisible();
  await page.getByRole("button", { name: /Toque para continuar/i }).click();

  await expect(page.getByText(/bomba/i)).toBeVisible();
  await page.getByRole("button", { name: /Toque para continuar/i }).click();

  await expect(page.getByText(/pedra/i)).toBeVisible();
  await page.getByRole("button", { name: /Toque para continuar/i }).click();

  await expect(page.getByRole("button", { name: /^JOGAR$/i })).toBeVisible({ timeout: 10000 });

  const repeat = page.getByRole("button", { name: /Repetir instrução/i });
  await expect(repeat).toBeVisible();
});