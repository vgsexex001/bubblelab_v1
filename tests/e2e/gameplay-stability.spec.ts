import { test, expect } from "@playwright/test";

test("treino — dois tiros, pontos só após ação e sem API financeira", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "390", "métrica e jogabilidade medidas em 390");
  test.setTimeout(60_000);
  const financial: string[] = [];
  page.on("request", (request) => {
    if (/\/api\/(game|payments|withdrawals)/.test(request.url())) financial.push(request.url());
  });

  const started = Date.now();
  await page.addInitScript(() => localStorage.removeItem("bubblecash-tutorial"));
  await page.goto("/game?tutorial=1", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /COMEÇAR TREINO/i }).click();
  const canvas = page.locator("canvas").first();
  await expect(canvas).toBeVisible({ timeout: 15000 });
  const loadMs = Date.now() - started;

  const before = await page.evaluate(() => (window as unknown as { __bubblelab?: { shots: number } }).__bubblelab?.shots ?? 0);
  const box = await canvas.boundingBox();
  expect(box).toBeTruthy();
  const x = box!.x + box!.width * 0.5;
  const y = box!.y + box!.height * 0.35;
  for (let i = 0; i < 2; i++) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(700);
  }

  const probe = await page.evaluate(() => {
    const game = (window as unknown as { __bubblelab?: { fps: () => number; textures: () => number; shots: number } }).__bubblelab;
    const memory = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
    let frames = 0;
    return new Promise<{ shots: number; fps: number; textures: number; heap: number | null; raf: number }>((resolve) => {
      const start = performance.now();
      const tick = (now: number) => {
        frames += 1;
        if (now - start < 1000) requestAnimationFrame(tick);
        else {
          resolve({
            shots: game?.shots ?? 0,
            fps: Math.round(game?.fps?.() ?? 0),
            textures: game?.textures?.() ?? 0,
            heap: memory ? memory.usedJSHeapSize : null,
            raf: frames,
          });
        }
      };
      requestAnimationFrame(tick);
    });
  });

  expect(probe.shots).toBeGreaterThanOrEqual(before + 2);
  expect(financial).toEqual([]);
  expect(probe.textures).toBeGreaterThan(0);
  expect(probe.textures).toBeLessThan(40);
  console.log(
    JSON.stringify({
      loadMs,
      shots: probe.shots,
      phaserFps: probe.fps,
      rafFrames: probe.raf,
      textures: probe.textures,
      heapBytes: probe.heap,
    })
  );
});
