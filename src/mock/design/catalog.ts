import { type DesignValues, readDesign } from "./dtcg.ts";
import { DARK_NAMES, DESIGN_NAMES, type DesignName } from "./names.ts";

/** 必須の名前ごとの CSS の値 */
export type DesignVars = Record<DesignName, string>;

/** 見本で選べる 1 つの見た目（採用したもの、案、雛形の既定） */
export type DesignOption = {
  /** URL の option の値: adopted、option-<n>、default */
  id: string;
  /** 案を切り替える欄に出す名前 */
  label: string;
  /** 読んだファイル（リポジトリのルートからのパス）。雛形の既定は undefined */
  file?: string;
  light: DesignVars;
  /** ダークモード。ダークモードが要で、ダークモードのファイルがあるときだけ */
  dark?: DesignVars;
  /** 読めなかった名前と理由（その名前は雛形の既定の値で補う） */
  problems: string[];
};

/** 製品のファイル（パスはリポジトリのルートから。JSON は読んだ値、Markdown は本文） */
export type DesignSources = {
  /** docs/03-ui/design.dtcg.json、docs/03-ui/design-options/option-<n>.dtcg.json と、それぞれの .dark.dtcg.json（本文か読んだ値） */
  files: Record<string, unknown>;
  /** docs/03-ui/design-brief.md の本文 */
  brief?: string;
  /** docs/03-ui/design.md の本文 */
  design?: string;
};

export const ADOPTED_FILE = "docs/03-ui/design.dtcg.json";
const OPTION_FILE = /^docs\/03-ui\/design-options\/option-([1-9][0-9]*)\.dtcg\.json$/;
const EXT = ".dtcg.json";
const DARK_EXT = ".dark.dtcg.json";

/** デザイン指示書の「要件」の表で、ダークモードの「指定」が「要」か */
export function darkRequired(brief: string | undefined): boolean {
  if (brief === undefined) return false;
  return brief.split(/\r?\n/).some((line) => /^\|\s*ダークモード\s*\|\s*要\s*\|/.test(line.trim()));
}

/** デザイン方針の「案」の節の表にあるトークンのファイル。節が無ければ undefined */
export function listedOptionFiles(design: string | undefined): Set<string> | undefined {
  if (design === undefined) return undefined;
  const lines = design.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === "## 案");
  if (start < 0) return undefined;
  const files = new Set<string>();
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith("## ")) break;
    for (const m of line.matchAll(/`(docs\/03-ui\/design-options\/[^`]+)`/g)) {
      if (m[1]) files.add(m[1]);
    }
  }
  return files;
}

function fill(read: DesignValues, base: DesignVars, names: readonly DesignName[]): DesignVars {
  const vars = { ...base };
  for (const name of names) {
    const v = read.values[name];
    if (v !== undefined) vars[name] = v;
  }
  return vars;
}

/** 雛形の既定の値（default.dtcg.json と default.dark.dtcg.json）を読む。読めなければ雛形の誤り */
export function readDefaults(
  light: unknown,
  dark: unknown,
): { light: DesignVars; dark: DesignVars } {
  const names = Object.keys(DESIGN_NAMES) as DesignName[];
  const l = readDesign(light, names);
  const d = readDesign(dark, DARK_NAMES);
  const problems = [...l.problems, ...d.problems];
  if (problems.length > 0) throw new Error(`雛形の既定の値を読めない: ${problems.join("、")}`);
  const lightVars = l.values as DesignVars;
  return { light: lightVars, dark: fill(d, lightVars, DARK_NAMES) };
}

/**
 * 見本で選べる見た目の一覧。並びは、採用したもの、案 1〜n。どちらも無ければ雛形の既定だけ。
 * - 案は、デザイン方針の「案」の表にあるファイルだけ（デザイン方針が無ければ、あるファイルのすべて）
 * - ダークモードは、デザイン指示書のダークモードが要で、<名前>.dark.dtcg.json があるときだけ。
 *   雛形の既定は、デザイン指示書が無いか、ダークモードが要のときにダークモードを持つ
 * - 読めない名前は、雛形の既定の値で補い、problems に理由を入れる
 */
export function buildOptions(
  sources: DesignSources,
  defaults: { light: DesignVars; dark: DesignVars },
): DesignOption[] {
  const dark = darkRequired(sources.brief);
  const listed = listedOptionFiles(sources.design);
  const allNames = Object.keys(DESIGN_NAMES) as DesignName[];

  function option(id: string, label: string, file: string): DesignOption {
    const light = readDesign(sources.files[file], allNames);
    const result: DesignOption = {
      id,
      label,
      file,
      light: fill(light, defaults.light, allNames),
      problems: light.problems.map((p) => `${file} の ${p}`),
    };
    const darkFile = `${file.slice(0, -EXT.length)}${DARK_EXT}`;
    if (dark && darkFile in sources.files) {
      const d = readDesign(sources.files[darkFile], DARK_NAMES);
      result.dark = fill(d, { ...result.light, ...pickColors(defaults.dark) }, DARK_NAMES);
      result.problems.push(...d.problems.map((p) => `${darkFile} の ${p}`));
    }
    return result;
  }

  const options: DesignOption[] = [];
  if (ADOPTED_FILE in sources.files) options.push(option("adopted", "採用したもの", ADOPTED_FILE));
  const numbered = Object.keys(sources.files)
    .map((file) => ({ file, n: Number(OPTION_FILE.exec(file)?.[1]) }))
    .filter(({ file, n }) => Number.isInteger(n) && (listed === undefined || listed.has(file)))
    .sort((a, b) => a.n - b.n);
  for (const { file, n } of numbered) options.push(option(`option-${n}`, `案 ${n}`, file));
  if (options.length === 0) options.push(defaultOption(sources, defaults));
  return options;
}

function pickColors(vars: DesignVars): Partial<DesignVars> {
  return Object.fromEntries(DARK_NAMES.map((name) => [name, vars[name]]));
}

/** 製品の画面に当てる見た目: 採用したもの。無ければ雛形の既定（案は当てない） */
export function appOption(
  sources: DesignSources,
  defaults: { light: DesignVars; dark: DesignVars },
): DesignOption {
  const options = buildOptions({ ...sources, design: undefined }, defaults);
  const adopted = options.find((o) => o.id === "adopted");
  return adopted ?? defaultOption(sources, defaults);
}

/** 雛形の既定。デザイン指示書が無いか、ダークモードが要のときにダークモードを持つ */
function defaultOption(
  sources: DesignSources,
  defaults: { light: DesignVars; dark: DesignVars },
): DesignOption {
  const dark = sources.brief === undefined || darkRequired(sources.brief);
  return {
    id: "default",
    label: "雛形の既定",
    light: defaults.light,
    dark: dark ? defaults.dark : undefined,
    problems: [],
  };
}
