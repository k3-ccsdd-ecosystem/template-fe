import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const NODE_MODULES = fileURLToPath(new URL("../node_modules/", import.meta.url));

/** core の配布物の gate-checker */
export const GATE_CHECK = ".ccsdd/gate-checker/dist/gate-check.mjs";

/** Node.js のスクリプトを、シェルを通さずに実行し、終了コードを返す */
export function runNode(script: string, args: string[], env = process.env): number {
  const result = spawnSync(process.execPath, [script, ...args], { stdio: "inherit", env });
  return result.status ?? 1;
}

/** node_modules のパッケージのコマンドを、シェルを通さずに Node.js で実行し、終了コードを返す */
export function runBin(pkg: string, bin: string, args: string[], env = process.env): number {
  const dir = join(NODE_MODULES, pkg);
  const manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as {
    bin?: string | Record<string, string>;
  };
  const path = typeof manifest.bin === "string" ? manifest.bin : manifest.bin?.[bin];
  if (path === undefined) {
    throw new Error(`${pkg} にコマンド ${bin} が無い`);
  }
  return runNode(join(dir, path), args, env);
}

/** 入力記録の固定先を、取り出し先（.ccsdd/inputs/）に取り出す */
export function exportInputs(stage: number): number {
  return runNode(GATE_CHECK, ["--stage", String(stage), "--export-inputs", ".ccsdd/inputs"]);
}
