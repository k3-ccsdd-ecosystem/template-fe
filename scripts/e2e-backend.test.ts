import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type Backend, createBackend } from "./e2e-backend.ts";
import { mockState } from "./e2e-data.ts";

const PORT = 3917;
const URL = `http://localhost:${PORT}`;

/** メモリ上に件数を持つだけの BE（GET /health、POST /items、GET /items） */
const SERVER = `
import { createServer } from "node:http";
let items = 0;
createServer((req, res) => {
  if (req.url === "/health") return res.end("ok");
  if (req.url === "/items" && req.method === "POST") { items++; return res.end(String(items)); }
  if (req.url === "/items") return res.end(JSON.stringify({ items, database: process.env.DATABASE_PATH, cors: process.env.CORS_ORIGIN }));
  res.statusCode = 404; res.end();
}).listen(Number(process.env.PORT));
`;

let dir: string;
const started: Backend[] = [];

function backend(command = "node server.mjs"): Backend {
  const b = createBackend({ dir, command, port: PORT, timeoutMs: 15_000 });
  started.push(b);
  return b;
}

async function items(): Promise<{ items: number; database: string; cors: string }> {
  return (await (await fetch(`${URL}/items`)).json()) as {
    items: number;
    database: string;
    cors: string;
  };
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "e2e-backend-"));
  writeFileSync(join(dir, "server.mjs"), SERVER);
  writeFileSync(join(dir, "fail.mjs"), 'console.error("起動に失敗した"); process.exit(1);\n');
});

afterEach(async () => {
  for (const b of started.splice(0)) await b.stop();
  rmSync(dir, { recursive: true, force: true });
});

describe("createBackend", () => {
  it("起動し直すとデータが空になり、止めるとポートが空く", { timeout: 60_000 }, async () => {
    const be = backend();
    await be.start();
    expect(await items()).toEqual({
      items: 0,
      database: ":memory:",
      cors: "http://localhost:5173",
    });
    await fetch(`${URL}/items`, { method: "POST" });
    await fetch(`${URL}/items`, { method: "POST" });
    expect((await items()).items).toBe(2);

    await be.restart();
    expect((await items()).items).toBe(0);

    await be.stop();
    await expect(fetch(`${URL}/health`)).rejects.toThrow();
  });

  it("ポートで BE がすでに動いていれば、起動を失敗にする", { timeout: 60_000 }, async () => {
    await backend().start();
    await expect(backend().start()).rejects.toThrow(`${URL} で BE がすでに動いている`);
  });

  it("起動のコマンドが終わってしまったら、出力を添えて失敗にする", {
    timeout: 60_000,
  }, async () => {
    await expect(backend("node fail.mjs").start()).rejects.toThrow("起動に失敗した");
  });

  it("起動していなければ、止めても何もしない", async () => {
    await expect(backend().stop()).resolves.toBeUndefined();
  });
});

describe("mockState", () => {
  it("モックデータの状態の表示データの写しを返す", () => {
    mkdirSync(join(dir, "docs", "03-ui", "mock-data"), { recursive: true });
    const data = {
      screen: "SCR-1",
      sources: ["US-1-AC1"],
      states: { "3 件ある": { todos: [{ todoTitle: "牛乳を買う" }] } },
    };
    writeFileSync(join(dir, "docs", "03-ui", "mock-data", "SCR-1.json"), JSON.stringify(data));
    const values = mockState("SCR-1", "3 件ある", dir);
    expect(values).toEqual({ todos: [{ todoTitle: "牛乳を買う" }] });
    (values.todos as unknown[]).push({ todoTitle: "x" });
    expect(mockState("SCR-1", "3 件ある", dir)).toEqual({ todos: [{ todoTitle: "牛乳を買う" }] });
    expect(() => mockState("SCR-1", "空", dir)).toThrow("SCR-1 のモックデータに状態「空」が無い");
  });
});
