import { fireEvent, render, screen } from "@testing-library/react";
import createClient from "openapi-fetch";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dataSource, isMock } from "./data-source.ts";
import { restoreScheme } from "./design/scheme.ts";
import { SCHEME_ATTRIBUTE } from "./design/vars.ts";
import { SchemePicker } from "./MockStatePicker.tsx";
import { failureMessage, request } from "./request.ts";

type Paths = {
  "/todos": {
    get: {
      responses: {
        200: { content: { "application/json": { todoTitle: string }[] } };
        500: { content: { "application/json": { message: string } } };
      };
    };
  };
};

function client() {
  return createClient<Paths>({
    baseUrl: "http://localhost:3000",
    fetch: (req) => globalThis.fetch(req),
  });
}

describe("dataSource: モックと API の切り替え", () => {
  it("単体試験（mode test）はモックデータ", () => {
    expect(dataSource()).toBe("mock");
    expect(isMock()).toBe(true);
  });

  it("VITE_DATA_SOURCE があれば、それに従う", () => {
    vi.stubEnv("VITE_DATA_SOURCE", "api");
    expect(dataSource()).toBe("api");
    expect(isMock()).toBe(false);
    vi.stubEnv("VITE_DATA_SOURCE", "mock");
    expect(dataSource()).toBe("mock");
  });

  it("無ければモードで決める（development はモック、api と production は API）", () => {
    vi.stubEnv("MODE", "development");
    expect(dataSource()).toBe("mock");
    vi.stubEnv("MODE", "api");
    expect(dataSource()).toBe("api");
    vi.stubEnv("MODE", "production");
    expect(dataSource()).toBe("api");
  });
});

describe("request: 通信のエラー", () => {
  it("成功した応答の値を返す", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json([{ todoTitle: "牛乳を買う" }], { status: 200 })),
    );
    expect(await request(() => client().GET("/todos"))).toEqual({
      ok: true,
      data: [{ todoTitle: "牛乳を買う" }],
      status: 200,
    });
  });

  it("エラー応答はステータスによらず失敗", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ message: "x" }, { status: 500 })),
    );
    expect(await request(() => client().GET("/todos"))).toEqual({
      ok: false,
      reason: "error-response",
      status: 500,
      error: { message: "x" },
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ message: "x" }, { status: 404 })),
    );
    expect(await request(() => client().GET("/todos"))).toMatchObject({ ok: false, status: 404 });
  });

  it("応答が無い（fetch が失敗した）ときは失敗で、例外を投げない", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    expect(await request(() => client().GET("/todos"))).toEqual({
      ok: false,
      reason: "no-response",
    });
  });

  it("通信のエラーの文は「<操作>できませんでした」", () => {
    expect(failureMessage("追加")).toBe("追加できませんでした");
  });
});

describe("SchemePicker: 動くモックのカラーモード", () => {
  afterEach(() => {
    document.documentElement.removeAttribute(SCHEME_ATTRIBUTE);
    history.replaceState(null, "", "/");
  });

  it("ダークモードを選べないときは出さない", () => {
    render(<SchemePicker available={false} />);
    expect(screen.queryByLabelText("モックのカラーモード")).toBeNull();
  });

  it("選ぶと :root のカラーモードを置き、URL に残す", () => {
    history.replaceState(null, "", "/?x=1");
    render(<SchemePicker available={true} />);
    const picker = screen.getByLabelText("モックのカラーモード") as HTMLSelectElement;
    expect([...picker.options].map((o) => o.text)).toEqual(["ライトモード", "ダークモード"]);
    fireEvent.change(picker, { target: { value: "dark" } });
    expect(document.documentElement.getAttribute(SCHEME_ATTRIBUTE)).toBe("dark");
    expect(location.search).toBe("?x=1&scheme=dark");
    expect(picker.value).toBe("dark");
    fireEvent.change(picker, { target: { value: "light" } });
    expect(document.documentElement.getAttribute(SCHEME_ATTRIBUTE)).toBe("light");
  });

  it("ページを開いたときに URL のカラーモードを置き直す", () => {
    history.replaceState(null, "", "/?scheme=dark");
    restoreScheme();
    expect(document.documentElement.getAttribute(SCHEME_ATTRIBUTE)).toBe("dark");
  });

  it("API に接続する起動では URL のカラーモードを読まない（利用者の環境のカラーモードに従う）", () => {
    vi.stubEnv("VITE_DATA_SOURCE", "api");
    history.replaceState(null, "", "/?scheme=dark");
    restoreScheme();
    expect(document.documentElement.getAttribute(SCHEME_ATTRIBUTE)).toBeNull();
  });
});
