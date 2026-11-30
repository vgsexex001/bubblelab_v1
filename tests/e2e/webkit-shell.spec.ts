import { test, expect } from "@playwright/test";

/**
 * WebKit cobre login, cadastro e lobby.
 * A arena Phaser derruba o processo do WebKit neste host (crash nativo ao
 * carregar o bundle, sem exceção JavaScript). Isso não foi mascarado: o teste
 * da arena continua no Chromium. iPhone físico e a barra dinâmica do Safari
 * continuam fora do Playwright.
 */
test("webkit — login, cadastro e lobby sem promessa de prêmio", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: /Bem-vindo de volta/i })).toBeVisible();
  await expect(page.getByPlaceholder(/Telefone com DDD/i)).toBeVisible();
  await expect(page.getByText(/ganhe super prêmios/i)).toHaveCount(0);

  await page.goto("/signup", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: /Criar conta/i })).toBeVisible();
  await expect(page.getByPlaceholder(/Seu nome/i)).toBeVisible();

  await page.goto("/play", { waitUntil: "networkidle" });
  await expect(page.locator("img[alt='Bubble Cash']").first()).toHaveAttribute("src", /logo-bubble-cash\.png/);
  await expect(page.getByText(/Nenhum prêmio é garantido/i)).toBeVisible();
  await expect(page.getByText(/Recompensa mínima/i)).toHaveCount(0);
  await page.screenshot({ path: "tests/visual/candidates/390/lobby-webkit.png" });
});
