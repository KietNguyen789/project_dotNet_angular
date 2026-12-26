import { defineConfig, devices } from "@playwright/test";

const STR_BASE_URL = "http://127.0.0.1:4173";

// The tests answer every API call themselves (e2e/Aecu_MockApi.ts),
// so they need neither the backend nor a database.
export default defineConfig({
  testDir: "./e2e",
  timeout: 20_000,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL: STR_BASE_URL,
    trace: "retain-on-failure",
    // E2E_CHANNEL=msedge or chrome uses the installed browser; no download needed.
    channel: process.env.E2E_CHANNEL,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npx vite --host 127.0.0.1 --port 4173 --strictPort",
    url: STR_BASE_URL,
    env: { VITE_API_BASE_URL: "" },
    reuseExistingServer: false,
  },
});
