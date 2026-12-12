import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  blankComments,
  checkDesignValues,
  findDesignValues,
  listTargets,
} from "./design-values.ts";

function values(text: string, file = "src/screens/SCR-1.tsx") {
  return findDesignValues(text, file).map((f) => f.value);
}

describe("findDesignValues: 見つける値", () => {
  it("16 進数の色", () => {
    expect(values('const a = { color: "#fff" };')).toContain("#fff");
    expect(values('const a = "#1D4ED8";')).toEqual(["#1D4ED8"]);
    expect(values('const a = "#11223344";')).toEqual(["#11223344"]);
  });

  it("色の関数", () => {
    expect(values('const a = "rgb(0 0 0)";')).toEqual(["rgb("]);
    expect(values('const a = "oklch(0.5 0.1 200)";')).toEqual(["oklch("]);
    expect(values("const a = `color-mix(in srgb, red, blue)`;")).toContain("color-mix(");
  });

  it("style と CSS の色の名前", () => {
    expect(values('<p style={{ color: "red" }} />')).toEqual(['color: "red']);
    expect(values('<p style={{ backgroundColor: "White" }} />')).toEqual([
      'backgroundColor: "White',
    ]);
    expect(values(".a { border: 1px solid black; }", "src/screens/a.css")).toEqual([
      "border: 1px solid black",
      "1px",
    ]);
  });

  it("取り消し線などの線の指定に含めた色の名前（状態ごとの見え方）", () => {
    expect(values('<p style={{ textDecoration: "line-through red" }} />')).toEqual([
      'textDecoration: "line-through red',
    ]);
    expect(values(".a { text-decoration: underline blue; }", "src/screens/a.css")).toEqual([
      "text-decoration: underline blue",
    ]);
  });

  it("単位の付いた寸法（0 と 100% を除く）", () => {
    expect(values('<div style={{ padding: "8px 1rem" }} />')).toEqual(["8px", "1rem"]);
    expect(values('const a = "50%";')).toEqual(["50%"]);
    expect(values('const a = "-0.5em";')).toEqual(["-0.5em"]);
    expect(values(".a { margin: 12px; }", "src/a.css")).toEqual(["12px"]);
  });

  it("style の寸法のプロパティの数（px になる）", () => {
    expect(values("<div style={{ marginTop: 8, fontSize: 14.5 }} />")).toEqual([
      "marginTop: 8",
      "fontSize: 14.5",
    ]);
  });

  it("書体", () => {
    expect(values('<p style={{ fontFamily: "Arial" }} />')).toEqual(['fontFamily: "']);
    expect(values(".a { font-family: Meiryo, sans-serif; }", "src/a.css")).toEqual([
      "font-family: Meiryo, sans-serif",
    ]);
    expect(values(".a { font: bold 16px serif; }", "src/a.css")).toEqual([
      "font: bold 16px serif",
      "16px",
    ]);
  });

  it("行と列の位置を返す", () => {
    const [finding] = findDesignValues('const a = 1;\n  const b = "#000";\n', "src/a.ts");
    expect(finding).toEqual({
      file: "src/a.ts",
      line: 2,
      column: 14,
      value: "#000",
      reason: "色の値（16 進数）",
    });
  });
});

describe("findDesignValues: 見つけない値", () => {
  it("トークンの参照と部品の型のクラス", () => {
    expect(
      values(
        [
          'import { designVar, part } from "../mock/design/parts.ts";',
          '<div style={{ padding: designVar("space.md"), gap: designVar("space.sm") }}>',
          '  <button className={part("主な操作")}>追加する</button>',
          '  <p style={{ color: designVar("color.text"), background: designVar("color.background") }} />',
          '  <p style={{ fontFamily: "var(--design-font-family)" }} />',
          "</div>",
        ].join("\n"),
      ),
    ).toEqual([]);
    expect(
      values(
        ".a { font-family: var(--design-font-family); margin: var(--design-space-md); }",
        "src/a.css",
      ),
    ).toEqual([]);
  });

  it("線の種類だけの取り消し線と、トークンの色（状態ごとの見え方）", () => {
    expect(
      values(
        '<span style={{ textDecoration: "line-through", color: designVar("color.text-subtle") }} />',
      ),
    ).toEqual([]);
    expect(values(".a { text-decoration: line-through; }", "src/a.css")).toEqual([]);
    expect(
      values(".a { text-decoration: none; text-decoration-color: var(--x); }", "src/a.css"),
    ).toEqual([]);
  });

  it("0、100%、単位の無い数（flex、lineHeight、zIndex、opacity）、fr、時間、角度", () => {
    expect(
      values(
        '<div style={{ margin: 0, padding: "0px", width: "100%", flex: 1, lineHeight: 1.5, zIndex: 2, opacity: 0.5, gridTemplateColumns: "1fr 2fr", transition: "opacity 200ms", rotate: "90deg" }} />',
      ),
    ).toEqual([]);
  });

  it("コメントの中の値、Issue の番号、id のセレクタ、型の注記、識別子の中の数", () => {
    expect(
      values(
        [
          "// 背景は #fff、余白は 8px（コメント）",
          "/* color: red; 16px */",
          'const issue = "#12 を直す";',
          'document.querySelector("#root");',
          "type Props = { color: string; width: number };",
          "const h1px = 3; const item2 = 4;",
          "const rest = count % 2;",
        ].join("\n"),
      ),
    ).toEqual([]);
  });

  it("文字列の中の // はコメントとして扱わない", () => {
    expect(values('const url = "http://localhost:3000"; const c = "#abc";')).toEqual(["#abc"]);
  });
});

describe("blankComments", () => {
  it("位置と改行を保って、コメントを空白にする", () => {
    const text = 'a // x\nb /* y\nz */ "/* s */" `// t`';
    const out = blankComments(text, false);
    expect(out).toHaveLength(text.length);
    expect(out.split("\n")).toHaveLength(3);
    expect(out).toContain('"/* s */"');
    expect(out).toContain("`// t`");
    expect(out).not.toContain("x");
    expect(out).not.toContain("y");
  });

  it("CSS は // をコメントにしない", () => {
    expect(blankComments('a { background: url("//x"); } // b', true)).toContain("// b");
  });
});

describe("listTargets と checkDesignValues", () => {
  let root: string;

  function put(path: string, content: string) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "design-values-"));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it("雛形の部品、単体試験の準備、生成物、型の宣言、試験を対象にしない", () => {
    const bad = 'export const a = "#fff";\n';
    put("src/App.tsx", bad);
    put("src/screens/SCR-1.tsx", bad);
    put("src/screens/SCR-1.css", ".a { color: red; }\n");
    put("src/screens/SCR-1.test.tsx", bad);
    put("src/mock/design/parts.css", ".a { color: red; }\n");
    put("src/mock/fixed-style.ts", bad);
    put("src/test/setup.ts", bad);
    put("src/api/schema.d.ts", bad);
    put("src/env.d.ts", bad);
    put("src/data.json", '{ "color": "#fff" }');
    put("scripts/x.ts", bad);
    expect(listTargets(root)).toEqual([
      "src/App.tsx",
      "src/screens/SCR-1.css",
      "src/screens/SCR-1.tsx",
    ]);
    const result = checkDesignValues(root);
    expect(result.findings.map((f) => `${f.file}:${f.line}`)).toEqual([
      "src/App.tsx:1",
      "src/screens/SCR-1.css:1",
      "src/screens/SCR-1.tsx:1",
    ]);
  });

  it("src/ が無ければ対象は 0 件", () => {
    expect(checkDesignValues(root)).toEqual({ files: [], findings: [] });
  });
});
