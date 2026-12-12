// 製品の画面のコードに、デザイントークン以外の色・寸法・書体の値が無いことの検査（core の L140）。
// 決まりは構成規約（CLAUDE.md）の「見た目」にある
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** 見つけた値 */
export type DesignValueFinding = {
  /** リポジトリのルートからのパス */
  file: string;
  line: number;
  column: number;
  value: string;
  reason: string;
};

/** 検査するディレクトリと拡張子 */
const TARGET_DIR = "src";
const TARGET_EXT = /\.(ts|tsx|js|jsx|css)$/;

/** 検査しないパス（雛形の部品、単体試験の準備、生成物、型の宣言、試験） */
const EXCLUDED = [
  /^src\/mock\//,
  /^src\/test\//,
  /^src\/api\/schema\.d\.ts$/,
  /\.d\.ts$/,
  /\.test\.(ts|tsx|js|jsx)$/,
];

/** 検査の対象（src/ の下の .ts・.tsx・.js・.jsx・.css。EXCLUDED を除く） */
export function listTargets(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    let names: string[];
    try {
      names = readdirSync(join(root, dir));
    } catch {
      return;
    }
    for (const name of names.sort()) {
      const path = `${dir}/${name}`;
      if (statSync(join(root, path)).isDirectory()) walk(path);
      else if (TARGET_EXT.test(name) && !EXCLUDED.some((re) => re.test(path))) out.push(path);
    }
  };
  walk(TARGET_DIR);
  return out;
}

/** コメントを、位置を変えずに空白にする（CSS は /* *\/ だけ。文字列の中は残す） */
export function blankComments(text: string, css: boolean): string {
  const out = text.split("");
  let i = 0;
  let quote: string | undefined;
  const blank = (from: number, to: number) => {
    for (let k = from; k < to; k++) if (out[k] !== "\n" && out[k] !== "\r") out[k] = " ";
  };
  while (i < text.length) {
    const c = text[i];
    if (quote) {
      if (c === "\\") i += 2;
      else {
        if (c === quote) quote = undefined;
        i++;
      }
      continue;
    }
    if (c === '"' || c === "'" || (!css && c === "`")) {
      quote = c;
      i++;
    } else if (c === "/" && text[i + 1] === "*") {
      const end = text.indexOf("*/", i + 2);
      const stop = end < 0 ? text.length : end + 2;
      blank(i, stop);
      i = stop;
    } else if (!css && c === "/" && text[i + 1] === "/") {
      let stop = text.indexOf("\n", i);
      if (stop < 0) stop = text.length;
      blank(i, stop);
      i = stop;
    } else i++;
  }
  return out.join("");
}

/** CSS の色の名前（CSS Color Module Level 4 の named colors） */
const NAMED_COLORS = new Set(
  (
    "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown " +
    "burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan " +
    "darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid " +
    "darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet " +
    "deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro " +
    "ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki " +
    "lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow " +
    "lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray " +
    "lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine " +
    "mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen " +
    "mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace " +
    "olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred " +
    "papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue " +
    "saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey " +
    "snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow " +
    "yellowgreen"
  ).split(" "),
);

/** 色を値に取るプロパティ（CSS の名前と、React の style の名前） */
const COLOR_PROPERTIES =
  "color|background|background-color|backgroundColor|border|border-(?:top|right|bottom|left)|border(?:Top|Right|Bottom|Left)|border-color|borderColor|border-(?:top|right|bottom|left)-color|border(?:Top|Right|Bottom|Left)Color|outline|outline-color|outlineColor|fill|stroke|box-shadow|boxShadow|text-shadow|textShadow|text-decoration|textDecoration|text-decoration-color|textDecorationColor|caret-color|caretColor|accent-color|accentColor|column-rule-color|columnRuleColor";

/** 寸法を値に取る React の style のプロパティ（数は px になる） */
const DIMENSION_PROPERTIES =
  "width|height|minWidth|maxWidth|minHeight|maxHeight|margin|margin(?:Top|Right|Bottom|Left|Block|Inline)\\w*|padding|padding(?:Top|Right|Bottom|Left|Block|Inline)\\w*|gap|rowGap|columnGap|top|right|bottom|left|inset\\w*|fontSize|borderRadius|border\\w*Radius|borderWidth|border\\w*Width|outlineWidth|outlineOffset|letterSpacing|wordSpacing|flexBasis|textIndent";

const UNITS =
  "px|rem|em|ex|ch|lh|rlh|vw|vh|vmin|vmax|svh|svw|lvh|lvw|dvh|dvw|cqw|cqh|cm|mm|in|pt|pc|%";

type Rule = {
  re: RegExp;
  reason: string;
  css: boolean;
  ts: boolean;
  accept?: (m: RegExpExecArray) => boolean;
};

const RULES: Rule[] = [
  {
    re: /(?<![\w.&$#-])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g,
    reason: "色の値（16 進数）",
    css: true,
    ts: true,
  },
  {
    re: /(?<![\w.$-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\(/g,
    reason: "色の値（色の関数）",
    css: true,
    ts: true,
  },
  {
    re: new RegExp(`(?<![\\w$-])(?:${COLOR_PROPERTIES})\\s*:\\s*["'\`]?([^"'\`;{}\\n]*)`, "g"),
    reason: "色の値（色の名前）",
    css: true,
    ts: true,
    accept: (m) => !(m[1] ?? "").split(/[^a-zA-Z]+/).some((w) => NAMED_COLORS.has(w.toLowerCase())),
  },
  {
    re: new RegExp(`(?<![\\w.$#-])(-?(?:\\d+\\.?\\d*|\\.\\d+))(${UNITS})(?![\\w%-])`, "g"),
    reason: "寸法の値",
    css: true,
    ts: true,
    accept: (m) => Number(m[1]) === 0 || (m[2] === "%" && Number(m[1]) === 100),
  },
  {
    re: new RegExp(
      `(?<![\\w$-])(?:${DIMENSION_PROPERTIES})\\s*:\\s*(-?(?:\\d+\\.?\\d*|\\.\\d+))(?![\\w.%"'\`])`,
      "g",
    ),
    reason: "寸法の値（style の数は px になる）",
    css: false,
    ts: true,
    accept: (m) => Number(m[1]) === 0,
  },
  {
    re: /(?<![\w$-])(?:font-family|font)\s*:\s*(?!\s*(?:var\(|inherit\b|initial\b|unset\b|revert\b))[^;{}\n]+/g,
    reason: "書体の値",
    css: true,
    ts: false,
  },
  {
    re: /(?<![\w$-])(?:fontFamily|font)\s*:\s*["'`](?!\s*(?:var\(|inherit\b|initial\b|unset\b|revert\b))/g,
    reason: "書体の値",
    css: false,
    ts: true,
  },
];

/** 1 つのファイルの本文から、トークン以外の色・寸法・書体の値を探す */
export function findDesignValues(text: string, file: string): DesignValueFinding[] {
  const css = file.endsWith(".css");
  const body = blankComments(text, css);
  const lineStarts = [0];
  for (let i = 0; i < body.length; i++) if (body[i] === "\n") lineStarts.push(i + 1);
  const position = (index: number) => {
    let line = 0;
    while (line + 1 < lineStarts.length && (lineStarts[line + 1] ?? 0) <= index) line++;
    return { line: line + 1, column: index - (lineStarts[line] ?? 0) + 1 };
  };
  const findings: DesignValueFinding[] = [];
  for (const rule of RULES) {
    if (css ? !rule.css : !rule.ts) continue;
    for (const m of body.matchAll(rule.re)) {
      if (rule.accept?.(m)) continue;
      findings.push({ file, ...position(m.index), value: m[0].trim(), reason: rule.reason });
    }
  }
  return findings.sort((a, b) => a.line - b.line || a.column - b.column);
}

/** リポジトリのルートの下の検査の対象をすべて検査する */
export function checkDesignValues(root: string): {
  files: string[];
  findings: DesignValueFinding[];
} {
  const files = listTargets(root);
  const findings = files.flatMap((file) =>
    findDesignValues(readFileSync(join(root, file), "utf8"), file),
  );
  return { files, findings };
}
