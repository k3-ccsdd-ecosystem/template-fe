// 入力記録（docs/<段階>/inputs.md）と、入力の取り出し先（.ccsdd/inputs/<段階番号 2 桁>/<リポジトリ名>/<パス>）を読む
import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** 段階 3 と段階 6 の入力記録 */
export const STAGE3_INPUTS = "docs/03-ui/inputs.md";
export const STAGE6_INPUTS = "docs/06-integration/inputs.md";
/** E2E のステップの定義 */
export const STEPS = "e2e/steps/**/*.ts";
/** 入力の取り出し先 */
export const INPUTS_DIR = ".ccsdd/inputs";

/** 入力記録の「固定する参照先」の 1 行 */
export type Pin = { input: string; repo: string; path: string; commit: string };

export type Result<Value> = { ok: true; value: Value } | { ok: false; message: string };

/** Markdown の節（## <名前>）の最初の表。区切りの行を除き、セルの前後の ` を外す */
export function readTable(markdown: string, section: string): string[][] {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === `## ${section}`);
  if (start < 0) {
    return [];
  }
  const rows: string[][] = [];
  for (const line of lines.slice(start + 1)) {
    const text = line.trim();
    if (text.startsWith("## ") || (!text.startsWith("|") && rows.length > 0)) {
      break;
    }
    if (text.startsWith("|")) {
      const cells = text
        .replace(/^\||\|$/g, "")
        .split("|")
        .map((cell) => cell.trim().replace(/^`(.*)`$/, "$1"));
      if (!cells.every((cell) => /^:?-+:?$/.test(cell))) {
        rows.push(cells);
      }
    }
  }
  return rows;
}

/** 表の行を、見出しの名前で引けるようにする */
function records(rows: string[][]): Record<string, string>[] {
  const [header, ...body] = rows;
  return body.map((cells) =>
    Object.fromEntries((header ?? []).map((name, i) => [name, cells[i] ?? ""])),
  );
}

/** 入力記録の、小項目 ID（例: 4-5）の入力の行 */
export function readPin(root: string, file: string, subitem: string): Result<Pin> {
  const path = join(root, file);
  if (!existsSync(path)) {
    return { ok: false, message: `${file} が無い` };
  }
  const row = records(readTable(readFileSync(path, "utf8"), "固定する参照先")).find((r) =>
    (r.入力 ?? "").startsWith(`${subitem} `),
  );
  if (!row) {
    return { ok: false, message: `${file} に ${subitem} の行が無い` };
  }
  return {
    ok: true,
    value: {
      input: row.入力 ?? "",
      repo: row.リポジトリ ?? "",
      path: row.パス ?? "",
      commit: row.コミット ?? "",
    },
  };
}

/** 入力の取り出し先のパス（stage は入力記録の段階番号 2 桁） */
export function exported(stage: string, pin: Pin): string {
  const name = pin.repo.split("/")[1] ?? pin.repo;
  const rest = pin.path.replace(/^\.\/?$/, "").replace(/\/$/, "");
  return [INPUTS_DIR, stage, name, rest].filter((part) => part !== "").join("/");
}

/** MVP スライスの「スライス」で、MVP が「含む」のストーリー（US-<n>） */
export function mvpStories(markdown: string): string[] {
  return records(readTable(markdown, "スライス"))
    .filter((row) => row.MVP === "含む")
    .flatMap((row) => (row.ストーリー ?? "").match(/US-\d+/g) ?? []);
}

/** E2E を始めない理由。段階 6 の入力記録とステップの定義がそろうまでは始めない */
export function e2eSkipReason(root: string): string | undefined {
  const steps = globSync(STEPS, { cwd: root });
  if (!existsSync(join(root, STAGE6_INPUTS)) || steps.length === 0) {
    return `${STAGE6_INPUTS} と e2e/steps/ のステップの定義がそろっていないため、E2E を実行しない`;
  }
  return undefined;
}

/** 取り出した入力から、E2E の .feature（MVP のストーリー）と be の場所を決める */
export function e2eInputs(root: string): Result<{ features: string[]; backendDir: string }> {
  const stories = readPin(root, STAGE3_INPUTS, "2-2");
  if (!stories.ok) {
    return stories;
  }
  const mvp = readPin(root, STAGE3_INPUTS, "2-4");
  if (!mvp.ok) {
    return mvp;
  }
  const backend = readPin(root, STAGE6_INPUTS, "5-4");
  if (!backend.ok) {
    return backend;
  }
  const mvpFile = exported("03", mvp.value);
  if (!existsSync(join(root, mvpFile))) {
    return { ok: false, message: `${mvpFile} が無い。入力記録の固定先を取り出してから実行する` };
  }
  const features = mvpStories(readFileSync(join(root, mvpFile), "utf8")).map(
    (id) => `${exported("03", stories.value)}/${id}.feature`,
  );
  if (features.length === 0) {
    return { ok: false, message: `${mvpFile} に MVP が「含む」のストーリーが無い` };
  }
  const missing = features.filter((file) => !existsSync(join(root, file)));
  if (missing.length > 0) {
    return { ok: false, message: `MVP のストーリーの .feature が無い: ${missing.join("、")}` };
  }
  const backendDir = exported("06", backend.value);
  if (!existsSync(join(root, backendDir, "package.json"))) {
    return { ok: false, message: `${backendDir}/package.json が無い。be を取り出してから実行する` };
  }
  return { ok: true, value: { features, backendDir } };
}

/** API の型の生成元（段階 6 の入力記録の 4-5 openapi.yaml） */
export function openapiInput(root: string): Result<{ file: string; pin: Pin }> {
  const pin = readPin(root, STAGE6_INPUTS, "4-5");
  if (!pin.ok) {
    return pin;
  }
  const file = exported("06", pin.value);
  if (!existsSync(join(root, file))) {
    return { ok: false, message: `${file} が無い。入力記録の固定先を取り出してから実行する` };
  }
  return { ok: true, value: { file, pin: pin.value } };
}
