// npm run e2e: 入力記録の固定先を取り出し、固定した版の BE と FE を起動して、MVP の受け入れ条件の E2E を実行する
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
console.log(`E2E: ${inputs.value.features.join("、")}（be: ${inputs.value.backendDir}）`);
const generated = runBin("playwright-bdd", "bddgen", [], env);
if (generated !== 0) {
  process.exit(generated);
}
process.exit(runBin("@playwright/test", "playwright", ["test", ...process.argv.slice(2)], env));
