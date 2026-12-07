import { DESIGN_NAMES, type DesignName } from "./names.ts";

/**
 * Design Tokens Community Group の Format Module 2025.10 の JSON から、必須の名前の値を CSS の値にして読む。
 * 構文と値の検査は core の gate-checker が行う。ここでは読めない名前を problems に入れ、呼び出し側が既定の値で補う
 */

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };

const isObject = (v: unknown): v is JsonObject =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const ALIAS = /^\{([^{}]+)\}$/;

/** 読んだ値（CSS の値）と、読めなかった名前の理由 */
export type DesignValues = {
  values: Partial<Record<DesignName, string>>;
  problems: string[];
};

/** JSON の中のトークン（$value を持つオブジェクト）と、親のグループの $type */
function findToken(
  doc: JsonObject,
  path: string,
): { token: JsonObject; groupType?: string } | undefined {
  let node: Json = doc;
  let groupType: string | undefined;
  for (const key of path.split(".")) {
    if (!isObject(node)) return undefined;
    if (typeof node.$type === "string") groupType = node.$type;
    node = node[key] ?? null;
  }
  if (isObject(node) && !("$value" in node) && isObject(node.$root)) {
    if (typeof node.$type === "string") groupType = node.$type;
    node = node.$root;
  }
  return isObject(node) && "$value" in node ? { token: node, groupType } : undefined;
}

/** JSON Pointer（#/a/b）の指す値 */
function pointer(doc: JsonObject, ref: string): { path?: string; rest: string[]; value?: Json } {
  if (!ref.startsWith("#/"))
    throw new Error(`$ref「${ref}」は同じファイルの JSON Pointer ではない`);
  const keys = ref
    .slice(2)
    .split("/")
    .map((k) => k.replaceAll("~1", "/").replaceAll("~0", "~"));
  let node: Json = doc;
  for (let i = 0; i < keys.length; i++) {
    if (isObject(node) && "$value" in node)
      return { path: keys.slice(0, i).join("."), rest: keys.slice(i) };
    const k = keys[i] ?? "";
    if (Array.isArray(node) && /^\d+$/.test(k)) node = node[Number(k)] ?? null;
    else if (isObject(node) && k in node) node = node[k] ?? null;
    else throw new Error(`$ref「${ref}」の指す場所が無い`);
  }
  if (isObject(node) && "$value" in node) return { path: keys.join("."), rest: [] };
  return { rest: [], value: node };
}

/** トークンの値と型（参照を解決する） */
function resolve(doc: JsonObject, path: string, stack: string[]): { value: Json; type?: string } {
  if (stack.includes(path))
    throw new Error(`参照が循環している（${[...stack, path].join(" → ")}）`);
  const found = findToken(doc, path);
  if (!found) throw new Error(`トークン ${path} が無い`);
  const next = [...stack, path];
  const explicit = typeof found.token.$type === "string" ? found.token.$type : undefined;
  const raw = found.token.$value ?? null;
  const whole = typeof raw === "string" ? ALIAS.exec(raw) : null;
  if (whole) {
    const r = resolve(doc, whole[1] ?? "", next);
    return { value: r.value, type: explicit ?? r.type ?? found.groupType };
  }
  return { value: deep(doc, raw, next), type: explicit ?? found.groupType };
}

/** 値の中の参照（{a.b} と $ref）を解決した値 */
function deep(doc: JsonObject, raw: Json, stack: string[]): Json {
  if (typeof raw === "string") {
    const m = ALIAS.exec(raw);
    return m ? resolve(doc, m[1] ?? "", stack).value : raw;
  }
  if (Array.isArray(raw)) return raw.map((item) => deep(doc, item, stack));
  if (isObject(raw)) {
    if (typeof raw.$ref === "string" && Object.keys(raw).length === 1) {
      const p = pointer(doc, raw.$ref);
      if (p.path === undefined) return deep(doc, p.value ?? null, stack);
      let v = resolve(doc, p.path, stack).value;
      for (const k of p.rest.slice(1)) {
        if (Array.isArray(v) && /^\d+$/.test(k)) v = v[Number(k)] ?? null;
        else if (isObject(v) && k in v) v = v[k] ?? null;
        else throw new Error(`$ref「${raw.$ref}」の指す場所が無い`);
      }
      return v;
    }
    return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, deep(doc, v, stack)]));
  }
  return raw;
}

/** Color Module 2025.10 の色空間ごとの CSS の書き方 */
const COLOR_FUNCTIONS: Record<string, (c: string[]) => string> = {
  srgb: (c) => `color(srgb ${c.join(" ")}`,
  "srgb-linear": (c) => `color(srgb-linear ${c.join(" ")}`,
  hsl: ([h, s, l]) => `hsl(${h} ${pct(s)} ${pct(l)}`,
  hwb: ([h, w, b]) => `hwb(${h} ${pct(w)} ${pct(b)}`,
  lab: (c) => `lab(${c.join(" ")}`,
  lch: (c) => `lch(${c.join(" ")}`,
  oklab: (c) => `oklab(${c.join(" ")}`,
  oklch: (c) => `oklch(${c.join(" ")}`,
  "display-p3": (c) => `color(display-p3 ${c.join(" ")}`,
  "a98-rgb": (c) => `color(a98-rgb ${c.join(" ")}`,
  "prophoto-rgb": (c) => `color(prophoto-rgb ${c.join(" ")}`,
  rec2020: (c) => `color(rec2020 ${c.join(" ")}`,
  "xyz-d65": (c) => `color(xyz-d65 ${c.join(" ")}`,
  "xyz-d50": (c) => `color(xyz-d50 ${c.join(" ")}`,
};

function pct(v: string | undefined): string {
  return v === "none" ? "none" : `${v}%`;
}

/** CSS の総称の書体（引用符で囲まない） */
const GENERIC_FAMILIES = [
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace",
  "ui-rounded",
  "math",
  "emoji",
  "fangsong",
];

/** 型ごとに、トークンの値を CSS の値にする */
export function toCss(type: string, v: Json): string {
  if (type === "color") {
    if (!isObject(v) || typeof v.colorSpace !== "string") throw new Error("色の値の形ではない");
    const format = COLOR_FUNCTIONS[v.colorSpace];
    if (!format) throw new Error(`色空間 ${v.colorSpace} に対応していない`);
    const c = v.components;
    if (!Array.isArray(c) || c.length !== 3 || !c.every((x) => x === "none" || isNumber(x))) {
      throw new Error("components が 3 つの成分ではない");
    }
    const alpha = v.alpha === undefined ? "" : isNumber(v.alpha) ? ` / ${v.alpha}` : null;
    if (alpha === null) throw new Error("alpha が数ではない");
    return `${format(c.map(String))}${alpha})`;
  }
  if (type === "dimension") {
    if (!isObject(v) || !isNumber(v.value) || (v.unit !== "px" && v.unit !== "rem")) {
      throw new Error("寸法の値の形ではない");
    }
    return `${v.value}${v.unit}`;
  }
  if (type === "fontFamily") {
    const names = typeof v === "string" ? [v] : Array.isArray(v) ? v : [];
    if (names.length === 0 || !names.every((x) => typeof x === "string" && x.trim() !== "")) {
      throw new Error("書体の値の形ではない");
    }
    return (names as string[])
      .map((name) => (GENERIC_FAMILIES.includes(name) ? name : JSON.stringify(name)))
      .join(", ");
  }
  throw new Error(`型 ${type} に対応していない`);
}

/**
 * JSON（ファイルの本文か、読んだ値）から、names の値を CSS の値にして読む。読めない名前は problems に理由を入れる
 */
export function readDesign(source: unknown, names: readonly DesignName[]): DesignValues {
  const values: Partial<Record<DesignName, string>> = {};
  const problems: string[] = [];
  let doc = source;
  if (typeof source === "string") {
    try {
      doc = JSON.parse(source);
    } catch (error) {
      return { values, problems: [`JSON の構文の誤り（${(error as Error).message}）`] };
    }
  }
  if (!isObject(doc)) return { values, problems: ["JSON の最上位がオブジェクトではない"] };
  for (const name of names) {
    try {
      const r = resolve(doc, name, []);
      if (r.type !== DESIGN_NAMES[name]) {
        throw new Error(`型が ${DESIGN_NAMES[name]} ではない（${r.type ?? "型なし"}）`);
      }
      values[name] = toCss(r.type, r.value);
    } catch (error) {
      problems.push(`${name}: ${(error as Error).message}`);
    }
  }
  return { values, problems };
}
