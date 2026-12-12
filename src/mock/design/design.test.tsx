import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  buildOptions,
  type DesignSources,
  darkRequired,
  listedOptionFiles,
  readDefaults,
} from "./catalog.ts";
import defaultDark from "./default.dark.dtcg.json";
import defaultLight from "./default.dtcg.json";
import { readDesign, toCss } from "./dtcg.ts";
import { DARK_NAMES, DESIGN_NAMES, type DesignName, designVar } from "./names.ts";
import { PART_TYPES, part } from "./parts.ts";
import { Samples } from "./Samples.tsx";
import { rootCss, scopedStyle } from "./vars.ts";

const ALL = Object.keys(DESIGN_NAMES) as DesignName[];
const defaults = readDefaults(defaultLight, defaultDark);

/** sRGB の 16 進数の色を、Color Module の色の値にする */
function srgb(hex: string) {
  return {
    colorSpace: "srgb",
    components: [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255),
  };
}

/** 必須の名前をすべて持つトークンのファイル（色は primary だけ変える） */
function designFile(primary: string) {
  const color = (hex: string): { $value: unknown } => ({ $value: srgb(hex) });
  return {
    color: {
      $type: "color",
      background: color("#ffffff"),
      text: color("#000000"),
      "text-subtle": color("#555555"),
      primary: color(primary),
      "on-primary": color("#ffffff"),
      danger: color("#aa0000"),
      "on-danger": color("#ffffff"),
      border: color("#767676"),
      focus: { $value: "{color.primary}" },
    },
    font: {
      family: { $type: "fontFamily", $value: ["Noto Sans JP", "sans-serif"] },
      size: {
        $type: "dimension",
        body: { $value: { value: 16, unit: "px" } },
        heading: { $value: { value: 1.75, unit: "rem" } },
      },
    },
    space: {
      $type: "dimension",
      xs: { $value: { value: 2, unit: "px" } },
      sm: { $value: { value: 4, unit: "px" } },
      md: { $value: { value: 8, unit: "px" } },
      lg: { $value: { value: 16, unit: "px" } },
      xl: { $value: { $ref: "#/space/lg/$value" } },
    },
    radius: { $type: "dimension", $value: { value: 0, unit: "px" } },
  };
}

function darkFile(primary: string) {
  return {
    color: {
      $type: "color",
      ...Object.fromEntries(
        DARK_NAMES.map((name) => [name.slice("color.".length), { $value: srgb("#101010") }]),
      ),
      primary: { $value: srgb(primary) },
    },
  };
}

function brief(dark: "要" | "不要") {
  return [
    "## 要件",
    "",
    "| 項目 | 指定 | 出所 |",
    "|---|---|---|",
    `| ダークモード | ${dark} | 人の指示 |`,
    "| 見せる案の数 | 3 | core の既定 |",
  ].join("\n");
}

function designMd(options: number[]) {
  return [
    "## 案",
    "",
    "| 案 | 方向 | トークン |",
    "|---|---|---|",
    ...options.map(
      (n) => `| 案 ${n} | 方向 | \`docs/03-ui/design-options/option-${n}.dtcg.json\` |`,
    ),
    "",
    "## 案の見方と選び方",
    "",
    "`docs/03-ui/design-options/option-9.dtcg.json` は案の表の外",
  ].join("\n");
}

describe("readDesign: Format Module 2025.10 の JSON を CSS の値にする", () => {
  it("必須の名前を読み、グループの $type、{…} の参照、$ref を解決する", () => {
    const { values, problems } = readDesign(designFile("#1d4ed8"), ALL);
    expect(problems).toEqual([]);
    expect(values["color.primary"]).toBe(`color(srgb ${29 / 255} ${78 / 255} ${216 / 255})`);
    expect(values["color.focus"]).toBe(values["color.primary"]);
    expect(values["font.family"]).toBe('"Noto Sans JP", sans-serif');
    expect(values["font.size.heading"]).toBe("1.75rem");
    expect(values["space.xl"]).toBe("16px");
    expect(values.radius).toBe("0px");
  });

  it("色空間ごとの CSS の書き方と alpha", () => {
    expect(toCss("color", { colorSpace: "hsl", components: [210, 50, 40] })).toBe(
      "hsl(210 50% 40%)",
    );
    expect(toCss("color", { colorSpace: "hwb", components: ["none", 10, 20] })).toBe(
      "hwb(none 10% 20%)",
    );
    expect(toCss("color", { colorSpace: "oklch", components: [0.6, 0.1, 250], alpha: 0.5 })).toBe(
      "oklch(0.6 0.1 250 / 0.5)",
    );
    expect(toCss("color", { colorSpace: "display-p3", components: [1, 0, 0] })).toBe(
      "color(display-p3 1 0 0)",
    );
    expect(toCss("fontFamily", "system-ui")).toBe("system-ui");
  });

  it("読めない名前は problems に理由を入れ、値を返さない", () => {
    const doc = designFile("#1d4ed8");
    doc.color.focus = { $value: "{color.nothing}" };
    (doc.space as Record<string, unknown>).md = { $value: { value: 8, unit: "em" } };
    (doc.font.family as Record<string, unknown>).$type = "dimension";
    const { values, problems } = readDesign(doc, ALL);
    expect(values["color.focus"]).toBeUndefined();
    expect(values["space.md"]).toBeUndefined();
    expect(problems).toEqual([
      "color.focus: トークン color.nothing が無い",
      "font.family: 型が fontFamily ではない（dimension）",
      "space.md: 寸法の値の形ではない",
    ]);
  });

  it("参照の循環と、オブジェクトではない JSON", () => {
    const doc = designFile("#1d4ed8");
    doc.color.focus = { $value: "{color.focus}" };
    expect(readDesign(doc, ["color.focus"]).problems).toEqual([
      "color.focus: 参照が循環している（color.focus → color.focus）",
    ]);
    expect(readDesign([], ALL).problems).toEqual(["JSON の最上位がオブジェクトではない"]);
  });

  it("ファイルの本文を読み、構文の誤りは problems に入れる", () => {
    expect(readDesign(JSON.stringify(designFile("#1d4ed8")), ALL).problems).toEqual([]);
    const broken = readDesign('{ "color": ', ALL);
    expect(broken.values).toEqual({});
    expect(broken.problems).toHaveLength(1);
    expect(broken.problems[0]).toMatch(/^JSON の構文の誤り（/);
  });
});

/** WCAG 2.2 の相対輝度（sRGB） */
function luminance(css: string): number {
  const m = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(css);
  if (!m) throw new Error(`sRGB ではない: ${css}`);
  const [r, g, b] = [m[1], m[2], m[3]].map((x) => {
    const c = Number(x);
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe("雛形の既定の値", () => {
  it("必須の名前をすべて持つ（ダークモードは色の必須の名前）", () => {
    expect(readDesign(defaultLight, ALL).problems).toEqual([]);
    expect(readDesign(defaultDark, DARK_NAMES).problems).toEqual([]);
    expect(Object.keys(defaults.light).sort()).toEqual([...ALL].sort());
  });

  it.each([
    ["ライトモード", defaults.light],
    ["ダークモード", defaults.dark],
  ])("%s: core の配色の組のコントラスト比の基準を満たす", (_, vars) => {
    const pairs: [DesignName, DesignName, number][] = [
      ["color.text", "color.background", 4.5],
      ["color.text-subtle", "color.background", 4.5],
      ["color.on-primary", "color.primary", 4.5],
      ["color.on-danger", "color.danger", 4.5],
      ["color.danger", "color.background", 4.5],
      ["color.border", "color.background", 3],
      ["color.focus", "color.background", 3],
    ];
    for (const [fg, bg, min] of pairs) {
      expect(ratio(vars[fg], vars[bg]), `${fg} / ${bg}`).toBeGreaterThanOrEqual(min);
    }
  });

  it("雛形の既定が読めなければ、雛形の誤りとして止まる", () => {
    expect(() => readDefaults({}, defaultDark)).toThrow("雛形の既定の値を読めない");
  });
});

describe("buildOptions: 見本で選べる見た目", () => {
  const files = {
    "docs/03-ui/design.dtcg.json": designFile("#000001"),
    "docs/03-ui/design.dark.dtcg.json": darkFile("#000002"),
    "docs/03-ui/design-options/option-2.dtcg.json": designFile("#000003"),
    "docs/03-ui/design-options/option-10.dtcg.json": designFile("#000004"),
    "docs/03-ui/design-options/option-1.dtcg.json": designFile("#000005"),
    "docs/03-ui/design-options/option-1.dark.dtcg.json": darkFile("#000006"),
    "docs/03-ui/design-options/notes.dtcg.json": designFile("#000007"),
  };

  function ids(sources: DesignSources) {
    return buildOptions(sources, defaults).map((o) => `${o.id}:${o.label}:${o.dark ? "暗" : "-"}`);
  }

  it("ファイルが無ければ雛形の既定だけ（デザイン指示書が無ければダークモードも選べる）", () => {
    expect(ids({ files: {} })).toEqual(["default:雛形の既定:暗"]);
    expect(ids({ files: {}, brief: brief("不要") })).toEqual(["default:雛形の既定:-"]);
    expect(ids({ files: {}, brief: brief("要") })).toEqual(["default:雛形の既定:暗"]);
  });

  it("採用したもの、案 1〜n の順。案の番号は数の順で、ほかの名前のファイルは案にしない", () => {
    expect(ids({ files, brief: brief("要") })).toEqual([
      "adopted:採用したもの:暗",
      "option-1:案 1:暗",
      "option-2:案 2:-",
      "option-10:案 10:-",
    ]);
  });

  it("ダークモードが不要なら、ダークモードのファイルが残っていてもダークモードを選べない", () => {
    expect(ids({ files, brief: brief("不要") })).toEqual([
      "adopted:採用したもの:-",
      "option-1:案 1:-",
      "option-2:案 2:-",
      "option-10:案 10:-",
    ]);
  });

  it("デザイン方針があれば、「案」の表にある案だけ", () => {
    expect(ids({ files, brief: brief("要"), design: designMd([1, 2]) })).toEqual([
      "adopted:採用したもの:暗",
      "option-1:案 1:暗",
      "option-2:案 2:-",
    ]);
  });

  it("値はファイルから読み、読めない名前は既定の値で補って理由を残す", () => {
    const broken = designFile("#123456");
    broken.color.border = { $value: "{color.none}" };
    const [option] = buildOptions(
      { files: { "docs/03-ui/design-options/option-1.dtcg.json": broken } },
      defaults,
    );
    expect(option?.light["color.primary"]).toBe(
      `color(srgb ${0x12 / 255} ${0x34 / 255} ${0x56 / 255})`,
    );
    expect(option?.light["color.border"]).toBe(defaults.light["color.border"]);
    expect(option?.problems).toEqual([
      "docs/03-ui/design-options/option-1.dtcg.json の color.border: トークン color.none が無い",
    ]);
  });

  it("ダークモードは色の名前だけを差し替え、ほかの名前はライトモードの値を使う", () => {
    const [adopted] = buildOptions({ files, brief: brief("要") }, defaults);
    expect(adopted?.dark?.["color.primary"]).toBe(`color(srgb 0 0 ${2 / 255})`);
    expect(adopted?.dark?.["space.md"]).toBe("8px");
  });
});

describe("darkRequired と listedOptionFiles", () => {
  it("ダークモードの指定が「要」のときだけ真", () => {
    expect(darkRequired(brief("要"))).toBe(true);
    expect(darkRequired(brief("不要"))).toBe(false);
    expect(darkRequired("| ダークモード | {{要 / 不要}} | x |")).toBe(false);
    expect(darkRequired(undefined)).toBe(false);
  });

  it("「案」の節の表のファイルだけを返す。節が無ければ undefined", () => {
    expect([...(listedOptionFiles(designMd([1, 3])) ?? [])]).toEqual([
      "docs/03-ui/design-options/option-1.dtcg.json",
      "docs/03-ui/design-options/option-3.dtcg.json",
    ]);
    expect(listedOptionFiles("# デザイン方針")).toBeUndefined();
    expect(listedOptionFiles(undefined)).toBeUndefined();
  });
});

describe("vars: CSS のカスタムプロパティ", () => {
  it("製品の画面は :root に置き、ダークモードは利用者の環境が暗いときに差し替える", () => {
    const [adopted] = buildOptions(
      {
        files: {
          "docs/03-ui/design.dtcg.json": designFile("#000001"),
          "docs/03-ui/design.dark.dtcg.json": darkFile("#000002"),
        },
        brief: brief("要"),
      },
      defaults,
    );
    if (!adopted) throw new Error("採用したものが無い");
    const css = rootCss(adopted);
    expect(css).toContain(":root { --design-color-background: color(srgb 1 1 1);");
    expect(css).toContain("--design-space-md: 8px;");
    expect(css).toContain("@media (prefers-color-scheme: dark)");
    // 動くモックのカラーモードの切り替え（:root の data-design-scheme）は、利用者の環境のカラーモードより優先する
    expect(css).toContain(
      ':root[data-design-scheme="dark"] { --design-color-background: color(srgb 0.0627',
    );
    expect(css).toContain(
      ':root[data-design-scheme="light"] { --design-color-background: color(srgb 1 1 1);',
    );
    expect(rootCss({ ...adopted, dark: undefined })).not.toContain("@media");
    expect(scopedStyle(adopted.light, "dark")).toMatchObject({
      colorScheme: "dark",
      "--design-space-md": "8px",
    });
    expect(designVar("font.size.body")).toBe("var(--design-font-size-body)");
  });
});

describe("part: 部品の型のクラス", () => {
  it("core の部品の型 9 つに、それぞれ別のクラスがある", () => {
    expect(PART_TYPES).toEqual([
      "見出し",
      "本文",
      "主な操作",
      "ほかの操作",
      "注意を要する操作",
      "文字の入力",
      "選ぶ入力",
      "一覧の行",
      "違反時の表示",
    ]);
    expect(new Set(PART_TYPES.map(part)).size).toBe(9);
  });
});

describe("Samples: 見本", () => {
  afterEach(() => {
    history.replaceState(null, "", "/");
  });

  const sources: DesignSources = {
    files: {
      "docs/03-ui/design.dtcg.json": designFile("#000001"),
      "docs/03-ui/design-options/option-1.dtcg.json": designFile("#000005"),
      "docs/03-ui/design-options/option-1.dark.dtcg.json": darkFile("#000006"),
    },
    brief: brief("要"),
  };

  function main() {
    return screen.getByRole("main");
  }

  it("部品の型ごとに、通常・フォーカス・無効・違反時の見本を並べる", () => {
    render(<Samples options={buildOptions(sources, defaults)} />);
    for (const type of PART_TYPES) {
      expect(screen.getByRole("rowheader", { name: type })).toBeDefined();
    }
    expect(screen.getAllByRole("button", { name: "追加する" })).toHaveLength(3);
    const buttons = screen.getAllByRole("button", { name: "追加する" });
    expect(
      buttons.map((b) => [b.hasAttribute("data-sample-focus"), (b as HTMLButtonElement).disabled]),
    ).toEqual([
      [false, false],
      [true, false],
      [false, true],
    ]);
    const invalid = screen
      .getAllByRole("textbox", { name: "タイトル" })
      .filter((input) => input.getAttribute("aria-invalid") === "true");
    expect(invalid).toHaveLength(1);
    expect(invalid[0]?.getAttribute("aria-describedby")).toBeTruthy();
  });

  it("案を切り替えると見本の値が変わり、URL に残る。ダークモードのファイルがある案だけカラーモードを選べる", () => {
    render(<Samples options={buildOptions(sources, defaults)} />);
    const picker = screen.getByLabelText("見本の案") as HTMLSelectElement;
    expect([...picker.options].map((o) => o.text)).toEqual(["採用したもの", "案 1"]);
    expect(main().style.getPropertyValue("--design-color-primary")).toBe(
      `color(srgb 0 0 ${1 / 255})`,
    );
    expect(screen.queryByLabelText("見本のカラーモード")).toBeNull();

    fireEvent.change(picker, { target: { value: "option-1" } });
    expect(main().style.getPropertyValue("--design-color-primary")).toBe(
      `color(srgb 0 0 ${5 / 255})`,
    );
    fireEvent.change(screen.getByLabelText("見本のカラーモード"), { target: { value: "dark" } });
    expect(main().style.getPropertyValue("--design-color-primary")).toBe(
      `color(srgb 0 0 ${6 / 255})`,
    );
    expect(location.search).toBe("?option=option-1&scheme=dark");
  });

  it("URL の案とカラーモードで始める（再読み込みしても選んだ案のまま）", () => {
    history.replaceState(null, "", "/?option=option-1&scheme=dark");
    render(<Samples options={buildOptions(sources, defaults)} />);
    expect((screen.getByLabelText("見本の案") as HTMLSelectElement).value).toBe("option-1");
    expect(main().style.getPropertyValue("--design-color-primary")).toBe(
      `color(srgb 0 0 ${6 / 255})`,
    );
  });

  it("URL の案が無ければ先頭の案で始め、読めなかった値を示す", () => {
    history.replaceState(null, "", "/?option=option-9");
    const broken = designFile("#000001");
    broken.color.border = { $value: "{color.none}" };
    render(
      <Samples
        options={buildOptions({ files: { "docs/03-ui/design.dtcg.json": broken } }, defaults)}
      />,
    );
    expect((screen.getByLabelText("見本の案") as HTMLSelectElement).value).toBe("adopted");
    expect(screen.getByRole("status").textContent).toContain("color.border");
  });
});
