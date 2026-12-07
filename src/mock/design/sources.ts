import type { DesignSources } from "./catalog.ts";
import { readDefaults } from "./catalog.ts";
import defaultDark from "./default.dark.dtcg.json";
import defaultLight from "./default.dtcg.json";

/**
 * 製品のデザイントークン、デザイン指示書、デザイン方針を、Vite の import.meta.glob で読む。
 * ファイルが無ければ空のまま（雛形から作った直後も、依存の導入・ビルド・試験・起動が通る）。
 * 開発サーバでは、ファイルを書き換えると読み直す（見本を再読み込みすれば新しい値になる）。
 * トークンのファイルは本文のまま読み、構文の誤りがあっても画面と見本を止めない（読めない値は雛形の既定で補う）
 */
const json = import.meta.glob<string>(
  [
    "/docs/03-ui/design.dtcg.json",
    "/docs/03-ui/design.dark.dtcg.json",
    "/docs/03-ui/design-options/*.dtcg.json",
  ],
  { eager: true, query: "?raw", import: "default" },
);
const markdown = import.meta.glob<string>(
  ["/docs/03-ui/design-brief.md", "/docs/03-ui/design.md"],
  {
    eager: true,
    query: "?raw",
    import: "default",
  },
);

/** パスの先頭の / を外す（リポジトリのルートからのパスにする） */
function fromRoot<T>(modules: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.entries(modules).map(([path, value]) => [path.slice(1), value]));
}

const docs = fromRoot(markdown);

/** 製品のファイル */
export const productSources: DesignSources = {
  files: fromRoot(json),
  brief: docs["docs/03-ui/design-brief.md"],
  design: docs["docs/03-ui/design.md"],
};

/** 雛形の既定の値 */
export const defaults = readDefaults(defaultLight, defaultDark);
