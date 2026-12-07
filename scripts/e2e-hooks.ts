// E2E のシナリオの前に BE を起動し直し、データを空にする（core の L161）。playwright.config.ts がステップの定義と一緒に読む
import { createBdd } from "playwright-bdd";
import { type Backend, createBackend } from "./e2e-backend.ts";

const { Before, AfterAll } = createBdd();

let backend: Backend | undefined;

function current(): Backend {
  const dir = process.env.E2E_BACKEND_DIR;
  if (!dir) {
    throw new Error("E2E_BACKEND_DIR が無い。E2E は npm run e2e で実行する");
  }
  backend ??= createBackend({ dir });
  return backend;
}

Before({ name: "BE のデータを空にする（起動し直す）", timeout: 120_000 }, async () => {
  await current().restart();
});

AfterAll({ timeout: 30_000 }, async () => {
  await backend?.stop();
});
