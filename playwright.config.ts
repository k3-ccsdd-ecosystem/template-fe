import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";
import { BE_URL, FE_URL } from "./scripts/e2e-backend.ts";
import { STEPS } from "./scripts/inputs.ts";

// npm run e2e（scripts/e2e.ts）が、取り出した be の場所（E2E_BACKEND_DIR）と MVP のストーリーの .feature を渡す。
// BE は、シナリオの前に scripts/e2e-hooks.ts が起動し直す（データを空にする）。FE は API につないだ起動（npm run dev:api）
const features = process.env.E2E_FEATURES?.split(",") ?? [];

export default defineConfig({
  testDir: defineBddConfig({ features, steps: [STEPS, "scripts/e2e-hooks.ts"] }),
  forbidOnly: Boolean(process.env.CI),
  workers: 1,
  reporter: "list",
  use: {
    baseURL: FE_URL,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npm run dev:api",
      url: FE_URL,
      env: { VITE_API_BASE_URL: BE_URL },
    },
  ],
});
