import { test, expect } from "@playwright/test";

test("treino mobile — canvas inteiro, aviso simulado e mira", async ({ page }, testInfo) => {
  const viewport = testInfo.project.use.viewport ?? { width: 390, height: 844 };
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  await page.addInitScript(() => localStorage.removeItem("bubblecash-tutorial"));
  await page.goto("/game?tutorial=1", { waitUntil: "networkidle" });
  await expect(page.getByText(/saldo real não se move/i)).toBeVisible();
  await page.screenshot({
    path: `tests/visual/output/${testInfo.project.name}/iphone-welcome.png`,
    fullPage: false,
  });

  await page.getByRole("button", { name: /COMEÇAR TREINO/i }).click();
  await expect(page.getByText(/Modo treino · valores simulados/i)).toBeVisible();
  await expect(page.getByText(/arraste para mirar/i)).toBeVisible();

  const canvas = page.locator("canvas").first();
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  expect(box).toBeTruthy();
  expect(box!.x).toBeGreaterThanOrEqual(-1);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + 2);
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + 2);

  const card = page.locator("[data-tutorial-card]");
  const cardBox = await card.boundingBox();
  const banner = page.getByText(/Modo treino · valores simulados/i);
  const bannerBox = await banner.boundingBox();
  expect(cardBox).toBeTruthy();
  expect(bannerBox).toBeTruthy();
  expect(cardBox!.y).toBeGreaterThan(bannerBox!.y);
  expect(cardBox!.y + cardBox!.height).toBeLessThanOrEqual(box!.y + 2);

  const hand = page.locator("img[src*='hand-pointer']");
  await expect(hand).toBeVisible();
  const handBox = await hand.boundingBox();
  expect(handBox).toBeTruthy();
  expect(handBox!.y).toBeGreaterThan(box!.y + box!.height * 0.45);
  expect(handBox!.x).toBeGreaterThan(box!.x);
  expect(handBox!.x + handBox!.width).toBeLessThan(box!.x + box!.width);

  await page.screenshot({
    path: `tests/visual/output/${testInfo.project.name}/iphone-aim.png`,
    fullPage: false,
  });
});