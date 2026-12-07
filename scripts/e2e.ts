// npm run e2e: 入力記録の固定先を取り出し、固定した版の BE と FE を起動して、MVP の受け入れ条件の E2E を実行する
// BE の依存はここで 1 回入れ、BE の起動はシナリオごとに scripts/e2e-hooks.ts が行う（データを空にする）
import { spawnSync } from "node:child_process";
import { e2eInputs, e2eSkipReason } from "./inputs.ts";
import { exportInputs, runBin } from "./run-bin.ts";

const skip = e2eSkipReason(process.cwd());
if (skip !== undefined) {
  console.log(skip);
  process.exit(0);
}
if (exportInputs(6) !== 0) {
  console.error("入力記録の固定先を取り出せない");
  process.exit(1);
}
const inputs = e2eInputs(process.cwd());
if (!inputs.ok) {
  console.error(inputs.message);
  process.exit(1);
}
const env = {
  ...process.env,
  E2E_BACKEND_DIR: inputs.value.backendDir,
  E2E_FEATURES: inputs.value.features.join(","),
};
const now = new Date();
const pad = (value: number) => String(value).padStart(2, "0");
console.log(
  `E2E の開始: ${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`,
);
console.log(`E2E の対象: ${inputs.value.features.join("、")}（be: ${inputs.value.backendDir}）`);
const installed = spawnSync("npm ci", {
  cwd: inputs.value.backendDir,
  shell: true,
  stdio: "inherit",
});
if (installed.status !== 0) {
  console.error(`be の依存を入れられない（npm ci、${inputs.value.backendDir}）`);
  process.exit(1);
}
const generated = runBin("playwright-bdd", "bddgen", [], env);
if (generated !== 0) {
  process.exit(generated);
}
process.exit(runBin("@playwright/test", "playwright", ["test", ...process.argv.slice(2)], env));
