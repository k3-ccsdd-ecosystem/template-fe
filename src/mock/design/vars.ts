import type { CSSProperties } from "react";
import type { DesignOption, DesignVars } from "./catalog.ts";
import { cssVarName, type DesignName } from "./names.ts";

/** 必須の名前の値を、CSS のカスタムプロパティの宣言にする */
function declarations(vars: DesignVars): string {
  return (Object.entries(vars) as [DesignName, string][])
    .map(([name, value]) => `${cssVarName(name)}: ${value};`)
    .join(" ");
}

/** カラーモードを選ぶ :root の属性（動くモックのカラーモードの切り替えが置く。無ければ利用者の環境のカラーモードに従う） */
export const SCHEME_ATTRIBUTE = "data-design-scheme";

/**
 * 製品の画面に当てる CSS。:root にライトモードの値を置き、ダークモードがあれば、利用者の環境がダークモードのときに差し替える。
 * :root の data-design-scheme（light / dark）があれば、利用者の環境のカラーモードより優先する
 */
export function rootCss(option: DesignOption): string {
  const light = `${declarations(option.light)} color-scheme: light;`;
  if (!option.dark) return `:root { ${light} }`;
  const dark = `${declarations(option.dark)} color-scheme: dark;`;
  return [
    `:root { ${light} }`,
    `@media (prefers-color-scheme: dark) { :root { ${dark} } }`,
    `:root[${SCHEME_ATTRIBUTE}="light"] { ${light} }`,
    `:root[${SCHEME_ATTRIBUTE}="dark"] { ${dark} }`,
  ].join("\n");
}

/** 見本の枠に当てるスタイル（選んだ案とカラーモードの値を、枠の中だけに置く） */
export function scopedStyle(vars: DesignVars, scheme: "light" | "dark"): CSSProperties {
  const style: Record<string, string> = { colorScheme: scheme };
  for (const [name, value] of Object.entries(vars) as [DesignName, string][]) {
    style[cssVarName(name)] = value;
  }
  return style as CSSProperties;
}

/** 製品の画面に当てる CSS を、文書に 1 回だけ置く（置き直すときは中身を差し替える） */
export function applyRootCss(option: DesignOption): void {
  if (typeof document === "undefined") return;
  const id = "design-root";
  let element = document.getElementById(id);
  if (!element) {
    element = document.createElement("style");
    element.id = id;
    document.head.prepend(element);
  }
  element.textContent = rootCss(option);
}
