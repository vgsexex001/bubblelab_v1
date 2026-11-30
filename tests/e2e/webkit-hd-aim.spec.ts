import { expect, test, type Page } from "@playwright/test";

test.use({ deviceScaleFactor: 3 });

type Probe = {
  worldWidth: number;
  worldHeight: number;
  backingWidth: number;
  cssWidth: number;
  aimAngle: number;
  shooterX: number;
  shooterY: number;
  pointerX: number;
  pointerY: number;
  segmentX1: number;
  segmentY1: number;
  segmentX2: number;
  segmentY2: number;
  shots: number;
};

function clampAim(angle: number) {
  return Math.min(-0.22, Math.max(-Math.PI + 0.22, angle));
}

async function probeOf(page: Page) {
  return page.evaluate(() => (window as unknown as { __bubblelab: Probe }).__bubblelab);
}

async function aimAt(page: Page, box: { x: number; y: number; width: number; height: number }, fx: number, fy: number) {
  const x = box.x + box.width * fx;
  const y = box.y + box.height * fy;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y);
  await page.waitForTimeout(40);
  return { x, y };
}

test("chromium reproduz o arquivo da etapa e troca junto com o passo", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "390", "reprodução real medida no Chromium 390");
  test.setTimeout(60_000);
  await page.addInitScript(() => localStorage.removeItem("bubblecash-tutorial"));
  await page.goto("/game?tutorial=1", { waitUntil: "networkidle" });
  await page.getByText(/Treino gratuito para aprender a mirar/i).click();
  await page.waitForFunction(() => {
    const narration = (window as unknown as { __narration?: { src: string; paused: boolean; currentTime: number } }).__narration;
    return Boolean(narration && narration.src.includes("/welcome.") && narration.paused === false && narration.currentTime > 0);
  });
  await page.getByRole("button", { name: /COMEÇAR TREINO/i }).click();
  await page.waitForFunction(() => {
    const narration = (window as unknown as { __narration?: { src: string; paused: boolean; step: string } }).__narration;
    return Boolean(narration && narration.step === "aim" && narration.src.includes("/aim.") && narration.paused === false);
  });
});

test("densidade, mira e narração no treino", async ({ page }, testInfo) => {
  test.skip(!["360", "390", "1440", "390-webkit"].includes(testInfo.project.name));
  test.setTimeout(90_000);

  const financial: string[] = [];
  page.on("request", (request) => {
    if (/\/api\/(game|payments|withdrawals)/.test(request.url())) financial.push(request.url());
  });
  let crashed = false;
  page.on("crash", () => {
    crashed = true;
  });

  await page.addInitScript(() => {
    const log: { src: string; action: string }[] = [];
    (window as unknown as { __audioLog: typeof log }).__audioLog = log;
    class FakeAudio {
      src = "";
      paused = true;
      ended = false;
      currentTime = 0;
      volume = 1;
      preload = "auto";
      setAttribute() {}
      canPlayType(type: string) {
        return type.includes("ogg") ? "probably" : "";
      }
      pause() {
        this.paused = true;
        log.push({ src: this.src, action: "pause" });
      }
      play() {
        this.paused = false;
        log.push({ src: this.src, action: "play" });
        return Promise.resolve();
      }
      addEventListener() {}
      removeEventListener() {}
    }
    window.Audio = FakeAudio as unknown as typeof Audio;
    localStorage.removeItem("bubblecash-tutorial");
  });

  await page.goto("/game?tutorial=1", { waitUntil: "networkidle" });
  if (crashed) {
    throw new Error("O processo do navegador fechou ao abrir /game. Isso não é uma aprovação.");
  }

  await expect(page.getByText(/saldo real não se move/i)).toBeVisible();
  await page.getByText(/Treino gratuito para aprender a mirar/i).click();
  await page.getByRole("button", { name: /COMEÇAR TREINO/i }).click();
  await expect(page.getByText(/arraste para mirar/i)).toBeVisible();

  const canvas = page.locator("canvas").first();
  await expect(canvas).toBeVisible();
  await page.waitForFunction(() => {
    const probe = (window as unknown as { __bubblelab?: Probe }).__bubblelab;
    return Boolean(probe && probe.backingWidth > 0 && probe.cssWidth > 0);
  });

  await page.evaluate(() => {
    Object.defineProperty(window, "pageXOffset", { configurable: true, get: () => 90 });
    Object.defineProperty(window, "pageYOffset", { configurable: true, get: () => 220 });
  });

  const box = await canvas.boundingBox();
  expect(box).toBeTruthy();
  const viewport = page.viewportSize();
  expect(viewport).toBeTruthy();
  expect(box!.x).toBeGreaterThanOrEqual(-1);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport!.width + 2);
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport!.height + 2);
  const aspect = box!.width / box!.height;
  expect(Math.abs(aspect - 941 / 1672)).toBeLessThan(0.03);

  const dpr = await page.evaluate(() => window.devicePixelRatio);
  expect(dpr).toBeGreaterThan(2);

  const targets = [
    { name: "vertical", fx: 0.5, fy: 0.22 },
    { name: "diagonal", fx: 0.78, fy: 0.34 },
    { name: "lateral", fx: 0.16, fy: 0.48 },
  ];

  for (const target of targets) {
    const point = await aimAt(page, box!, target.fx, target.fy);
    const probe = await probeOf(page);
    const expectedX = ((point.x - box!.x) / box!.width) * probe.worldWidth;
    const expectedY = ((point.y - box!.y) / box!.height) * probe.worldHeight;
    expect(Math.abs(probe.pointerX - expectedX), target.name).toBeLessThan(probe.worldWidth * 0.04);
    expect(Math.abs(probe.pointerY - expectedY), target.name).toBeLessThan(probe.worldHeight * 0.04);
    const expectedAngle = clampAim(Math.atan2(expectedY - probe.shooterY, expectedX - probe.shooterX));
    expect(Math.abs(probe.aimAngle - expectedAngle), target.name).toBeLessThan(0.08);
    const segment = Math.atan2(probe.segmentY2 - probe.segmentY1, probe.segmentX2 - probe.segmentX1);
    let delta = segment - probe.aimAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    expect(Math.abs(delta), `${target.name} primeiro trecho`).toBeLessThan(0.2);
    expect(probe.segmentY2, target.name).toBeLessThan(probe.segmentY1);
    console.log(
      JSON.stringify({
        project: testInfo.project.name,
        aim: target.name,
        pointerErrorX: Number((probe.pointerX - expectedX).toFixed(2)),
        pointerErrorY: Number((probe.pointerY - expectedY).toFixed(2)),
        angleError: Number((probe.aimAngle - expectedAngle).toFixed(4)),
        segmentError: Number(delta.toFixed(4)),
      })
    );
  }

  const density = await probeOf(page);
  const densityRatio = density.backingWidth / density.cssWidth;
  console.log(
    JSON.stringify({
      project: testInfo.project.name,
      dpr,
      cssWidth: density.cssWidth,
      backingWidth: density.backingWidth,
      worldWidth: density.worldWidth,
      densityRatio: Number(densityRatio.toFixed(3)),
    })
  );
  expect(density.backingWidth).toBe(density.worldWidth);
  expect(density.worldWidth).toBeLessThanOrEqual(941);
  expect(densityRatio).toBeGreaterThan(1.75);

  const audioBeforeShot = await page.evaluate(
    () => (window as unknown as { __audioLog: { src: string; action: string }[] }).__audioLog
  );
  const aimPlays = audioBeforeShot.filter((entry) => entry.action === "play" && entry.src.includes("/aim.")).length;
  expect(aimPlays).toBe(1);

  await page.screenshot({
    path: `tests/visual/candidates/${testInfo.project.name}/aim-dpr3.png`,
    fullPage: false,
  });
  await page.mouse.up();
  await page.waitForFunction(() => ((window as unknown as { __bubblelab?: Probe }).__bubblelab?.shots ?? 0) >= 1);
  await expect(page.getByText(/Essa barra é a sua meta/i)).toBeVisible();

  const afterShot = await page.evaluate(() => {
    const log = (window as unknown as { __audioLog: { src: string; action: string }[] }).__audioLog;
    return log.filter((entry) => entry.action === "play").map((entry) => entry.src);
  });
  expect(afterShot.at(-1) ?? "").toContain("/progress.");
  expect(afterShot.filter((src) => src.includes("/aim.")).length).toBe(1);

  await page.getByRole("button", { name: /Repetir instrução/i }).click();
  const afterRepeat = await page.evaluate(() => {
    const log = (window as unknown as { __audioLog: { src: string; action: string }[] }).__audioLog;
    return log.filter((entry) => entry.action === "play").map((entry) => entry.src);
  });
  expect(afterRepeat.filter((src) => src.includes("/progress.")).length).toBe(2);
  expect(afterRepeat.at(-1) ?? "").toContain("/progress.");

  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const afterResume = await page.evaluate(() => {
    const log = (window as unknown as { __audioLog: { src: string; action: string }[] }).__audioLog;
    return log.filter((entry) => entry.action === "play" && entry.src.includes("/progress.")).length;
  });
  expect(afterResume).toBe(3);
  expect(financial).toEqual([]);
});
