import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/client',
  fullyParallel: false,
  workers: 1,
  webServer: {
    command: 'node /tmp/server.js',
    url: 'http://localhost:4040/tests/client/virtual-list-test.html',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
  use: {
    baseURL: 'http://localhost:4040',
  },
});
