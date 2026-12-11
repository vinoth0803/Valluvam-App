import { defineConfig, devices } from '@playwright/test';

const PORT = 5174;

export default defineConfig({
  testDir: './e2e',
  timeout: 150_000,
  fullyParallel: false,
  reporter: 'list',
  use: {
    ...devices['Pixel 7'],
    // Uses the Chrome already installed on the machine. Set PW_CHANNEL=msedge to use Edge.
    channel: process.env.PW_CHANNEL || 'chrome',
    baseURL: `http://localhost:${PORT}`,
    // software WebGL so the 3D stage also works headless / on CI
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
    trace: 'retain-on-failure',
  },
  // the dev server, because the test steers the game through the DEV-only window.__engine
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort --bypass-lock`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
