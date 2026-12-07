// E2E の BE の起動と停止（core の L161）。シナリオの前に BE を起動し直して、データを空にする（scripts/e2e-hooks.ts）。
// BE のデータはメモリ上（DATABASE_PATH=:memory:。template-be の既定）で、起動し直すと空になる
import { type ChildProcess, spawn, spawnSync } from "node:child_process";

/** 手元で起動する FE と BE（CLAUDE.md の「ローカルでの起動」と同じポート） */
export const FE_URL = "http://localhost:5173";
export const BE_PORT = 3000;
export const BE_URL = `http://localhost:${BE_PORT}`;

export type BackendOptions = {
  /** be のディレクトリ（npm run e2e が取り出した be） */
  dir: string;
  /** 起動のコマンド（既定 npm start） */
  command?: string;
  port?: number;
  /** 起動を待つ時間（ミリ秒） */
  timeoutMs?: number;
};

export type Backend = {
  url: string;
  /** 起動して、GET /health が応答するまで待つ。ポートが使われていれば失敗にする（別の版の BE で試験しない） */
  start: () => Promise<void>;
  /** 止めて、ポートが空くまで待つ */
  stop: () => Promise<void>;
  /** 止めてから起動する（データが空になる） */
  restart: () => Promise<void>;
};

async function healthy(url: string): Promise<boolean> {
  try {
    const response = await fetch(`${url}/health`, { signal: AbortSignal.timeout(1000) });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitFor(check: () => Promise<boolean>, timeoutMs: number): Promise<boolean> {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    if (await check()) return true;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return false;
}

/** プロセスを、子のプロセスごと止める（npm start は node を子に起動する） */
function killTree(child: ChildProcess): void {
  if (child.pid === undefined || child.exitCode !== null) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {
      // すでに止まっている
    }
  }
}

export function createBackend(options: BackendOptions): Backend {
  const port = options.port ?? BE_PORT;
  const url = `http://localhost:${port}`;
  const timeoutMs = options.timeoutMs ?? 60_000;
  let child: ChildProcess | undefined;
  let output = "";
  // E2E のワーカーが止まっても BE を残さない
  process.once("exit", () => {
    if (child) killTree(child);
  });

  async function start(): Promise<void> {
    if (await healthy(url)) {
      throw new Error(`${url} で BE がすでに動いている。止めてから E2E を実行する`);
    }
    output = "";
    const started = spawn(options.command ?? "npm start", {
      cwd: options.dir,
      shell: true,
      detached: process.platform !== "win32",
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        PORT: String(port),
        CORS_ORIGIN: FE_URL,
        DATABASE_PATH: ":memory:",
      },
    });
    child = started;
    const keep = (chunk: Buffer) => {
      output = (output + chunk.toString()).slice(-4000);
    };
    started.stdout?.on("data", keep);
    started.stderr?.on("data", keep);
    const ready = await waitFor(
      async () => started.exitCode !== null || (await healthy(url)),
      timeoutMs,
    );
    if (!ready || started.exitCode !== null) {
      killTree(started);
      child = undefined;
      throw new Error(
        `BE が起動しない（${options.command ?? "npm start"}、${options.dir}）\n${output}`,
      );
    }
  }

  async function stop(): Promise<void> {
    const running = child;
    child = undefined;
    if (!running) return;
    const exited = new Promise<void>((resolve) => {
      if (running.exitCode !== null) resolve();
      else running.once("exit", () => resolve());
    });
    killTree(running);
    await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 10_000))]);
    if (!(await waitFor(async () => !(await healthy(url)), 10_000))) {
      throw new Error(`BE を止められない（${url}）`);
    }
  }

  return {
    url,
    start,
    stop,
    restart: async () => {
      await stop();
      await start();
    },
  };
}
