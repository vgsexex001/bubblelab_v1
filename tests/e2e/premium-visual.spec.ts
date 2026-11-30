import { test, expect } from "@playwright/test";

/**
 * Larguras de celular no Chromium e uma passagem no WebKit.
 * Ainda dependem de aparelho físico: barra dinâmica do Safari, safe area real
 * do iPhone e a latência do toque na tela. O Playwright não substitui isso.
 */
const WIDTHS = [320, 360, 375, 390, 402, 430];
const ARENA_ASPECT = 941 / 1672;

test("identidade premium — logo, telas e arena sem corte lateral", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "390", "as larguras são varridas dentro deste teste");
  test.setTimeout(90_000);

  await page.addInitScript(() => localStorage.removeItem("bubblecash-tutorial"));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "networkidle" });
  const homeLogo = page.locator("img[alt='Bubble Cash']").first();
  await expect(homeLogo).toBeVisible();
  await expect(homeLogo).toHaveAttribute("src", /logo-bubble-cash\.png/);
  await expect(page.locator("img[alt='Mago lançando uma bolha na floresta encantada']")).toBeVisible();
  await page.screenshot({ path: "tests/visual/candidates/390/home.png" });

  await page.goto("/login", { waitUntil: "networkidle" });
  await expect(page.locator("img[alt='Bubble Cash']").first()).toHaveAttribute("src", /logo-bubble-cash\.png/);
  await page.screenshot({ path: "tests/visual/candidates/390/login.png" });

  await page.goto("/signup", { waitUntil: "networkidle" });
  await expect(page.locator("img[alt='Bubble Cash']").first()).toBeVisible();
  await page.screenshot({ path: "tests/visual/candidates/390/signup.png" });

  await page.goto("/play", { waitUntil: "networkidle" });
  await expect(page.locator("img[alt='Bubble Cash']").first()).toHaveAttribute("src", /logo-bubble-cash\.png/);
  await page.screenshot({ path: "tests/visual/candidates/390/lobby.png" });

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 780 });
    await page.goto("/game?tutorial=1", { waitUntil: "networkidle" });
    const canvas = page.locator("canvas").first();
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    expect(box, `canvas em ${width}`).toBeTruthy();
    expect(box!.x).toBeGreaterThanOrEqual(-1);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 2);
    expect(box!.y + box!.height).toBeLessThanOrEqual(782);
    expect(Math.abs(box!.width / box!.height - ARENA_ASPECT)).toBeLessThan(0.04);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(overflow).toBeLessThanOrEqual(width + 2);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/game?tutorial=1", { waitUntil: "networkidle" });
  await expect(page.getByText(/saldo real não se move/i)).toBeVisible();
  await page.screenshot({ path: "tests/visual/candidates/390/welcome.png" });
  await page.getByRole("button", { name: /COMEÇAR TREINO/i }).click();
  await expect(page.getByText(/Modo treino · valores simulados/i)).toBeVisible();
  await expect(page.getByText(/0 pts/i)).toBeVisible();
  await expect(page.getByText(/Pontos simulados/i)).toBeVisible();
  await expect(page.getByText(/arraste para mirar/i)).toBeVisible();
  const hand = page.locator("img[src*='hand-pointer']");
  await expect(hand).toBeVisible();
  await page.screenshot({ path: "tests/visual/candidates/390/aim.png" });
});
