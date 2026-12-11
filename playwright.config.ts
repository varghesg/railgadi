import { defineConfig } from '@playwright/test';

const port = 8080;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
  },
  // Runs the built app: the server serves the built client and the mock provider.
  webServer: {
    command: 'npm run build && npm run start -w server',
    url: `http://127.0.0.1:${port}/healthz`,
    reuseExistingServer: !process.env['CI'],
    timeout: 180_000,
    env: {
      NODE_ENV: 'development',
      HOST: '127.0.0.1',
      PORT: String(port),
      // The tests make many searches from one address.
      RATE_LIMIT_PER_MINUTE: '1000',
    },
  },
});
