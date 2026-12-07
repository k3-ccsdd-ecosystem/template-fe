import "./parts.css";
import { appOption } from "./catalog.ts";
import { defaults, productSources } from "./sources.ts";
import { applyRootCss } from "./vars.ts";

export { type DesignName, designVar } from "./names.ts";

/**
 * 部品の型（core が決める。画面仕様の「要素」の「見た目」の値）と、そのスタイルの CSS のクラス。
 * スタイル（使うトークンと、フォーカス・無効・違反時の見た目）は parts.css にある
 */
export const PART_CLASSES = {
  見出し: "design-part-heading",
  本文: "design-part-body",
  主な操作: "design-part-primary-action",
  ほかの操作: "design-part-secondary-action",
  注意を要する操作: "design-part-danger-action",
  文字の入力: "design-part-text-input",
  選ぶ入力: "design-part-choice-input",
  一覧の行: "design-part-list-row",
  違反時の表示: "design-part-error-message",
} as const;

/** 部品の型 */
export type PartType = keyof typeof PART_CLASSES;

/** 部品の型の一覧（core の並び） */
export const PART_TYPES = Object.keys(PART_CLASSES) as PartType[];

/**
 * 要素に当てる部品の型のクラス（例: <button className={part("主な操作")}>）。
 * 画面仕様の「見た目」の値をそのまま渡す
 */
export function part(type: PartType): string {
  return PART_CLASSES[type];
}

// 製品の画面に、採用したデザイントークン（無ければ雛形の既定）を当てる
applyRootCss(appOption(productSources, defaults));
