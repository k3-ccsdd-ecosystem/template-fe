// E2E と API クライアントの生成の入力を、入力の取り出し先（.ccsdd/inputs/<段階番号 2 桁>/<リポジトリ名>/<パス>）から探す
import { existsSync, globSync } from "node:fs";

/** 段階 6 の入力記録 */
export const STAGE6_INPUTS = "docs/06-integration/inputs.md";
/** E2E のステップの定義 */
export const STEPS = "e2e/steps/**/*.ts";
/** 段階 3 の入力記録で固定した spec のストーリー群 */
export const FEATURES = ".ccsdd/inputs/03/*/docs/02-ux/stories/*.feature";
/** 段階 6 の入力記録で固定した be（リポジトリ全体） */
const BACKENDS = ".ccsdd/inputs/06/*/package.json";
/** 段階 6 の入力記録で固定した be の openapi.yaml */
const OPENAPIS = ".ccsdd/inputs/06/*/docs/04-api/openapi.yaml";

export type Plan<Run> =
  | { kind: "skip"; message: string }
  | { kind: "error"; message: string }
  | ({ kind: "run" } & Run);

function find(root: string, pattern: string): string[] {
  return globSync(pattern, { cwd: root })
    .map((path) => path.replaceAll("\\", "/"))
    .sort();
}

/** E2E を実行するか。段階 6 の入力記録とステップの定義がそろうまでは実行しない */
export function planE2e(root: string): Plan<{ backendDir: string }> {
  if (!existsSync(`${root}/${STAGE6_INPUTS}`) || find(root, STEPS).length === 0) {
    return {
      kind: "skip",
      message: `${STAGE6_INPUTS} と e2e/steps/ のステップの定義がそろっていないため、E2E を実行しない`,
    };
  }
  if (find(root, FEATURES).length === 0) {
    return {
      kind: "error",
      message: `${FEATURES} が無い。入力記録の固定先を取り出してから実行する`,
    };
  }
  const backends = find(root, BACKENDS);
  if (backends.length !== 1) {
    return {
      kind: "error",
      message: `${BACKENDS} がちょうど 1 つではない（${backends.length} 件）。入力記録の固定先を取り出してから実行する`,
    };
  }
  return { kind: "run", backendDir: (backends[0] as string).replace(/\/package\.json$/, "") };
}

/** API クライアントを生成するか。段階 6 の入力記録ができるまでは生成しない */
export function planGenerateApi(root: string): Plan<{ input: string }> {
  if (!existsSync(`${root}/${STAGE6_INPUTS}`)) {
    return { kind: "skip", message: `${STAGE6_INPUTS} が無いため、API クライアントを生成しない` };
  }
  const inputs = find(root, OPENAPIS);
  if (inputs.length !== 1) {
    return {
      kind: "error",
      message: `${OPENAPIS} がちょうど 1 つではない（${inputs.length} 件）。入力記録の固定先を取り出してから実行する`,
    };
  }
  return { kind: "run", input: inputs[0] as string };
}
