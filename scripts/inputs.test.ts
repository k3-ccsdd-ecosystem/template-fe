import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { planE2e, planGenerateApi } from "./inputs.ts";

let root: string;

function put(path: string) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), "");
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "fe-inputs-"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("planE2e", () => {
  it("段階 6 の入力記録が無ければ実行しない", () => {
    put("e2e/steps/US-1.ts");
    expect(planE2e(root).kind).toBe("skip");
  });

  it("ステップの定義が無ければ実行しない", () => {
    put("docs/06-integration/inputs.md");
    put("e2e/steps/.gitkeep");
    expect(planE2e(root).kind).toBe("skip");
  });

  it("入力記録とステップの定義があり、.feature が無ければ誤り", () => {
    put("docs/06-integration/inputs.md");
    put("e2e/steps/US-1.ts");
    put(".ccsdd/inputs/06/todo-be/package.json");
    expect(planE2e(root)).toMatchObject({ kind: "error" });
  });

  it("be が無ければ誤り", () => {
    put("docs/06-integration/inputs.md");
    put("e2e/steps/US-1.ts");
    put(".ccsdd/inputs/03/todo-spec/docs/02-ux/stories/US-1.feature");
    expect(planE2e(root)).toMatchObject({ kind: "error" });
  });

  it("入力がそろえば、取り出した be の場所で実行する", () => {
    put("docs/06-integration/inputs.md");
    put("e2e/steps/US-1.ts");
    put(".ccsdd/inputs/03/todo-spec/docs/02-ux/stories/US-1.feature");
    put(".ccsdd/inputs/06/todo-be/package.json");
    expect(planE2e(root)).toEqual({ kind: "run", backendDir: ".ccsdd/inputs/06/todo-be" });
  });
});

describe("planGenerateApi", () => {
  it("段階 6 の入力記録が無ければ生成しない", () => {
    expect(planGenerateApi(root).kind).toBe("skip");
  });

  it("入力記録があり、openapi.yaml が無ければ誤り", () => {
    put("docs/06-integration/inputs.md");
    expect(planGenerateApi(root)).toMatchObject({ kind: "error" });
  });

  it("openapi.yaml が複数あれば誤り", () => {
    put("docs/06-integration/inputs.md");
    put(".ccsdd/inputs/06/a-be/docs/04-api/openapi.yaml");
    put(".ccsdd/inputs/06/b-be/docs/04-api/openapi.yaml");
    expect(planGenerateApi(root)).toMatchObject({ kind: "error" });
  });

  it("取り出した openapi.yaml から生成する", () => {
    put("docs/06-integration/inputs.md");
    put(".ccsdd/inputs/06/todo-be/docs/04-api/openapi.yaml");
    expect(planGenerateApi(root)).toEqual({
      kind: "run",
      input: ".ccsdd/inputs/06/todo-be/docs/04-api/openapi.yaml",
    });
  });
});
