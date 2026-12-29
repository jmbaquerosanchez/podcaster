import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env.CI);

// The server of the app runs inside the tests, and React looks here to choose its version. By
// default Playwright says "test", and it would be the one for development.
process.env.NODE_ENV = 'production';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  // By default it is half of the cores, and that many Chromes can fill the memory of the machine.
  workers: isCI ? 1 : 2,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    // The full Chrome, not the reduced build that Playwright uses without a window.
    channel: 'chromium',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        // Playwright hides the scrollbars by default, and one of the tests is about them.
        launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] },
      },
    },
    {
      name: 'mobile',
      // 320 pixels is the narrowest width the app supports.
      use: { ...devices['Pixel 7'], viewport: { width: 320, height: 640 } },
    },
  ],
});
