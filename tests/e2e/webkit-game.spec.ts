import { test, expect } from "@playwright/test";

/**
 * Confirma que a arena abre no WebKit depois de carregar o Phaser pré-compilado.
 * Safe area real, barra dinâmica do Safari e interrupção de áudio por ligação
 * continuam dependendo de um iPhone físico.
 */
test("webkit — a arena Phaser abre e aceita um tiro", async ({ page }, testInfo) => {
  test.skip(!["390", "390-webkit"].includes(testInfo.project.name), "uma passagem no Chromium e outra no WebKit");
  test.setTimeout(60_000);
  let crashed = false;
  page.on("crash", () => {
    crashed = true;
  });
  await page.addInitScript(() => localStorage.removeItem("bubblecash-tutorial"));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/game?tutorial=1", { waitUntil: "domcontentloaded" });
  if (crashed) {
    throw new Error("O processo do WebKit caiu ao executar /game, sem exceção JavaScript.");
  }
  await expect(page.getByText(/Bem-vindo ao Bubble Cash/i)).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: /COMEÇAR TREINO/i }).click();
  const canvas = page.locator("canvas").first();
  await expect(canvas).toBeVisible({ timeout: 15000 });
  const box = await canvas.boundingBox();
  expect(box).toBeTruthy();
  expect(box!.width).toBeGreaterThan(200);
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height * 0.4);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(800);
  const shots = await page.evaluate(
    () => (window as unknown as { __bubblelab?: { shots: number } }).__bubblelab?.shots ?? 0
  );
  expect(shots).toBeGreaterThanOrEqual(1);
});
