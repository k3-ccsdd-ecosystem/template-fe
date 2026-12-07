import type { CSSProperties } from "react";
import type { DesignOption, DesignVars } from "./catalog.ts";
import { cssVarName, type DesignName } from "./names.ts";

/** 必須の名前の値を、CSS のカスタムプロパティの宣言にする */
function declarations(vars: DesignVars): string {
  return (Object.entries(vars) as [DesignName, string][])
    .map(([name, value]) => `${cssVarName(name)}: ${value};`)
    .join(" ");
}

/**
 * 製品の画面に当てる CSS。:root に明るい配色の値を置き、暗い配色があれば、利用者の環境が暗い配色のときに差し替える
 */
export function rootCss(option: DesignOption): string {
  const light = `:root { ${declarations(option.light)} color-scheme: light; }`;
  if (!option.dark) return light;
  return `${light}\n@media (prefers-color-scheme: dark) { :root { ${declarations(option.dark)} color-scheme: dark; } }`;
}

/** 見本の枠に当てるスタイル（選んだ案と配色の値を、枠の中だけに置く） */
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
