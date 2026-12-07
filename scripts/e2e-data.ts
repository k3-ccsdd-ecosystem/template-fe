// E2E の前提のデータの値（core の L161）: 画面仕様の「状態」で、その受け入れ条件を出所に持つ状態のモックデータの値を使う
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * モックデータ（docs/03-ui/mock-data/<画面>.json）の、ある状態の表示データ（識別名ごとの値。行の並びは行の配列）。
 * 例: const { todos } = mockState("SCR-1", "3 件ある");
 */
export function mockState(
  screen: string,
  state: string,
  root = process.cwd(),
): Record<string, unknown> {
  const file = join(root, "docs", "03-ui", "mock-data", `${screen}.json`);
  const data = JSON.parse(readFileSync(file, "utf8")) as {
    states?: Record<string, Record<string, unknown>>;
  };
  const values = data.states?.[state];
  if (values === undefined) {
    throw new Error(`${screen} のモックデータに状態「${state}」が無い`);
  }
  return structuredClone(values);
}
