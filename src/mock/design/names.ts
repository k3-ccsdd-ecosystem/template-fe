/**
 * デザイントークンの必須の名前と型（core のテンプレート templates/fe/03-ui/design.dtcg.json と同じ）。
 * 製品ごとの見た目の違いは、この名前の値だけにする（core の L137）
 */
export const DESIGN_NAMES = {
  "color.background": "color",
  "color.text": "color",
  "color.text-subtle": "color",
  "color.primary": "color",
  "color.on-primary": "color",
  "color.danger": "color",
  "color.on-danger": "color",
  "color.border": "color",
  "color.focus": "color",
  "font.family": "fontFamily",
  "font.size.body": "dimension",
  "font.size.heading": "dimension",
  "space.xs": "dimension",
  "space.sm": "dimension",
  "space.md": "dimension",
  "space.lg": "dimension",
  "space.xl": "dimension",
  radius: "dimension",
} as const;

/** デザイントークンの必須の名前 */
export type DesignName = keyof typeof DESIGN_NAMES;

/** ダークモードのファイル（<名前>.dark.dtcg.json）が持つ名前（色の必須の名前だけ） */
export const DARK_NAMES = (Object.keys(DESIGN_NAMES) as DesignName[]).filter(
  (name) => DESIGN_NAMES[name] === "color",
);

/** 名前ごとの CSS のカスタムプロパティ（例: space.md → --design-space-md） */
export function cssVarName(name: DesignName): string {
  return `--design-${name.replaceAll(".", "-")}`;
}

/**
 * 製品の画面のコードが、余白・色・書体の値の代わりに書く参照（例: designVar("space.md") → var(--design-space-md)）。
 * 値は、採用したデザイントークン（docs/03-ui/design.dtcg.json）から入る
 */
export function designVar(name: DesignName): string {
  return `var(${cssVarName(name)})`;
}
