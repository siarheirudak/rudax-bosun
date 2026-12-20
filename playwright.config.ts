import { defineConfig } from '@playwright/test';

const viewports = [
  { name: '375', width: 375, height: 812 },
  { name: '390', width: 390, height: 844 },
  { name: '412', width: 412, height: 892 },
] as const;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'pnpm --filter @rudax-bosun/pwa preview --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
  },
  projects: viewports.flatMap((viewport) => [
    {
      name: `chromium-${viewport.name}`,
      use: {
        browserName: 'chromium',
        viewport: { width: viewport.width, height: viewport.height },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: `webkit-${viewport.name}`,
      use: {
        browserName: 'webkit',
        viewport: { width: viewport.width, height: viewport.height },
      },
    },
  ]),
});
