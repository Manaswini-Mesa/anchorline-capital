import { defineConfig } from "@playwright/test";

// Browsers are NOT downloaded automatically. One-time: npx playwright install chromium  (~150 MB)
export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  use: { baseURL: "http://localhost:3000" },
  webServer: { command: "npm run start", url: "http://localhost:3000", reuseExistingServer: true, timeout: 60_000 },
});
