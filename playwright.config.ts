import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";
import { STEPS } from "./scripts/inputs.ts";

// 手元で起動する FE と BE（CLAUDE.md の「ローカルでの起動」と同じポート）
const FE_URL = "http://localhost:5173";
const BE_PORT = 3000;
const BE_URL = `http://localhost:${BE_PORT}`;
// npm run e2e（scripts/e2e.ts）が、取り出した be の場所と MVP のストーリーの .feature を渡す
const backendDir = process.env.E2E_BACKEND_DIR;
const features = process.env.E2E_FEATURES?.split(",") ?? [];

export default defineConfig({
  testDir: defineBddConfig({ features, steps: STEPS }),
  forbidOnly: Boolean(process.env.CI),
  workers: 1,
  reporter: "list",
  use: {
    baseURL: FE_URL,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    ...(backendDir
      ? [
          {
            command: "npm ci && npm start",
            cwd: backendDir,
            url: `${BE_URL}/health`,
            env: { PORT: String(BE_PORT), CORS_ORIGIN: FE_URL },
            timeout: 180_000,
          },
        ]
      : []),
    {
      command: "npm run dev",
      url: FE_URL,
      env: { VITE_API_BASE_URL: BE_URL },
    },
  ],
});
