// npm run e2e: 固定した版の BE と FE を起動し、ストーリー群の受け入れ条件の E2E を実行する
import { planE2e } from "./inputs.ts";
import { runBin } from "./run-bin.ts";

const plan = planE2e(process.cwd());
if (plan.kind === "skip") {
  console.log(plan.message);
  process.exit(0);
}
if (plan.kind === "error") {
  console.error(plan.message);
  process.exit(1);
}
const env = { ...process.env, E2E_BACKEND_DIR: plan.backendDir };
const generated = runBin("playwright-bdd", "bddgen", [], env);
if (generated !== 0) {
  process.exit(generated);
}
process.exit(runBin("@playwright/test", "playwright", ["test", ...process.argv.slice(2)], env));
