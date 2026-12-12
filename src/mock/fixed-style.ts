import type { CSSProperties } from "react";

/**
 * 評価のための部品（モックの状態の選択、初期の表示に戻す操作、見本の案とカラーモードの切り替え）の決まった見た目。
 * 製品のデザイントークンを使わず、製品の画面と見分けられるようにする（core の L141）。
 * インラインのスタイルにして、製品の CSS の要素への指定に左右されないようにする
 */
const font: CSSProperties = {
  fontFamily: "system-ui, sans-serif",
  fontSize: "14px",
  fontWeight: 400,
  lineHeight: 1.4,
  letterSpacing: "normal",
  textTransform: "none",
};

/** 評価のための部品をまとめる枠（黒の破線の枠と灰色の背景） */
export const fixedBox: CSSProperties = {
  ...font,
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "8px",
  margin: "0",
  padding: "6px 8px",
  color: "#111111",
  background: "#f0f0f0",
  border: "2px dashed #111111",
  borderRadius: "0",
  colorScheme: "light",
  boxSizing: "border-box",
};

/** 評価のための部品の欄の名前 */
export const fixedLabel: CSSProperties = {
  ...font,
  display: "inline-flex",
  alignItems: "center",
  gap: "4px",
  color: "#111111",
};

/** 評価のための部品の選択欄とボタン */
export const fixedControl: CSSProperties = {
  ...font,
  margin: "0",
  padding: "2px 6px",
  color: "#111111",
  background: "#ffffff",
  border: "1px solid #111111",
  borderRadius: "2px",
  outlineColor: "#111111",
  cursor: "pointer",
};
