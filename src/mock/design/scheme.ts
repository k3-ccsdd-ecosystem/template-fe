import { useSyncExternalStore } from "react";
import { isMock } from "../data-source.ts";
import { appDesign } from "./app.ts";
import { SCHEME_ATTRIBUTE } from "./vars.ts";

/**
 * 動くモックの配色の切り替え（core の L170）。
 * 評価者が選ぶと :root の data-design-scheme を置き、利用者の環境の配色より優先する。選んだ配色は URL の scheme に残す
 * （再読み込みしても選んだ配色のまま）。評価のための部品を出さない起動では、利用者の環境の配色に従う
 */
export type Scheme = "light" | "dark";

const listeners = new Set<() => void>();

/** 暗い配色を選べるか（製品の画面が暗い配色を持つ。採用したトークンが無ければ、デザイン指示書が無いかダークモードが要のときの雛形の既定） */
export function canSwitchScheme(): boolean {
  return appDesign.dark !== undefined;
}

function environmentScheme(): Scheme {
  return globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** いまの配色（選んでいなければ利用者の環境の配色） */
export function currentScheme(): Scheme {
  if (typeof document === "undefined") return "light";
  const selected = document.documentElement.getAttribute(SCHEME_ATTRIBUTE);
  return selected === "dark" || selected === "light" ? selected : environmentScheme();
}

/** 配色を選ぶ。URL の scheme に残す */
export function setScheme(scheme: Scheme): void {
  document.documentElement.setAttribute(SCHEME_ATTRIBUTE, scheme);
  const params = new URLSearchParams(location.search);
  params.set("scheme", scheme);
  history.replaceState(history.state, "", `${location.pathname}?${params}${location.hash}`);
  for (const listener of listeners) listener();
}

/** URL の scheme を読み直して、配色を置き直す（ページを開いたときに 1 回）。API に接続する起動では読まない */
export function restoreScheme(): void {
  if (typeof document === "undefined" || !canSwitchScheme() || !isMock()) return;
  const scheme = new URLSearchParams(location.search).get("scheme");
  if (scheme === "dark" || scheme === "light") {
    document.documentElement.setAttribute(SCHEME_ATTRIBUTE, scheme);
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** いまの配色と、選ぶ関数 */
export function useScheme(): [Scheme, (scheme: Scheme) => void] {
  const scheme = useSyncExternalStore(subscribe, currentScheme, () => "light" as Scheme);
  return [scheme, setScheme];
}

restoreScheme();
