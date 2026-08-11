import { defineConfig, devices } from "@playwright/test";

const playwrightPort = process.env.PLAYWRIGHT_PORT ?? "3000";
const playwrightHost = process.env.PLAYWRIGHT_HOST ?? "127.0.0.1";
const playwrightBaseUrl = `http://${playwrightHost}:${playwrightPort}`;
const webServerCommand = process.env.E2E_SUPABASE === "true"
  ? `npm run build && npm run start -- --hostname 127.0.0.1 --port ${playwrightPort}`
  : `npm run dev -- --hostname 127.0.0.1 --port ${playwrightPort}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  use: { baseURL: playwrightBaseUrl, trace: "retain-on-failure" },
  webServer: {
    command: webServerCommand,
    url: playwrightBaseUrl,
    reuseExistingServer: process.env.E2E_SUPABASE !== "true",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["iPhone 13"] } },
  ],
});
