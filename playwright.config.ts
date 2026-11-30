import { defineConfig, devices } from "@playwright/test";

const PORT = process.env.PORT ?? "3099";

export default defineConfig({
  testDir: "tests",
  testMatch: [/\.spec\.ts$/],
  fullyParallel: false,
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "off",
    screenshot: "off",
  },
  projects: [
    {
      name: "360",
      use: {
        browserName: "chromium",
        viewport: { width: 360, height: 800 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: "390",
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
    {
      name: "430",
      use: { viewport: { width: 430, height: 932 }, isMobile: true, hasTouch: true },
    },
    {
      name: "1440",
      use: { viewport: { width: 1440, height: 900 } },
    },
    {
      name: "390-webkit",
      testMatch: /webkit-shell\.spec\.ts/,
      use: {
        browserName: "webkit",
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    port: Number(PORT),
    reuseExistingServer: true,
    timeout: 120_000,
  },
});