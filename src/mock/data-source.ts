/**
 * 画面のデータの出所（モックと API の切り替え。core の L160）。
 * - 設定値 VITE_DATA_SOURCE（mock / api）があれば、それに従う
 * - 無ければ Vite のモードで決める: npm run dev（development）と単体試験（test）はモックデータ、
 *   npm run dev:api（api）と npm run build（production）は API
 * 画面のコードは、接続の後もモックの部品とモックデータを残し、この値で使い分ける（CLAUDE.md の「モックと API の切り替え」）
 */
export type DataSource = "mock" | "api";

export function dataSource(): DataSource {
  const explicit = import.meta.env.VITE_DATA_SOURCE;
  if (explicit === "mock" || explicit === "api") return explicit;
  const mode = import.meta.env.MODE;
  return mode === "development" || mode === "test" ? "mock" : "api";
}

/** 画面がモックデータで動くか */
export function isMock(): boolean {
  return dataSource() === "mock";
}
