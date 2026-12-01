# 構成規約（fe）

この fe リポジトリのコードの書き方。段階 3 のモックと段階 6 の接続の実装ループ、段階 6 の E2E のステップの定義は、この規約に従う。

## 1. 技術

| 用途 | ライブラリ |
|---|---|
| 画面 | React 19、TypeScript 5.9 |
| ビルドと開発サーバ | Vite 8 |
| 単体試験 | Vitest 4、Testing Library（`@testing-library/react`、`@testing-library/user-event`）、jsdom |
| lint と整形 | Biome |
| API クライアント | openapi-typescript（型の生成）、openapi-fetch（要求の送信） |
| E2E | Playwright（Chromium）、playwright-bdd |

- 使うライブラリは上の表のものだけにする。足すときは雛形（template-fe）へ Issue を出す

## 2. ディレクトリ

| パス | 置くもの |
|---|---|
| `src/main.tsx` | エントリ |
| `src/App.tsx` | 画面の切り替え |
| `src/screens/SCR-<n>.tsx` | 画面（画面仕様 1 つに 1 ファイル） |
| `src/components/<コンポーネント名>.tsx` | コンポーネント一覧のコンポーネント |
| `src/mock/` | モックデータの状態の選択（`useMockState`、`MockStatePicker`） |
| `src/api/client.ts` | API クライアント |
| `src/api/schema.d.ts` | API の型（`npm run generate:api` の生成物） |
| `src/config.ts`、`src/env.d.ts` | 設定値と、その型 |
| `e2e/steps/US-<n>.ts` | E2E のステップの定義（ストーリー 1 つに 1 ファイル） |

- 成果物は `docs/`、判定記録は `gates/` に置かれる。コードは上の表の場所に置く

## 3. 書き方

- コンポーネントは関数で書き、名前付きで export する。コンポーネントの名前とファイル名は、コンポーネント一覧の名前（PascalCase）にする
- 画面仕様の表示データの識別名は、英語の lowerCamelCase（例: `todoTitle`）で画面の中で一意にする。モックデータの JSON のキーとコードの変数・props に同じ名前を使う
- 相対パスの import に拡張子（`.ts`、`.tsx`）を付ける
- 型の除去で消せる構文だけを使う（enum と namespace の代わりに、ユニオン型とオブジェクト）
- 画面の切り替えは `src/App.tsx` の状態（`useState`）で行う
- 操作と入力は、役割の分かる要素（`button`、`label` を付けた `input` など）で作る

### モック（段階 3）

- 画面は `docs/03-ui/mock-data/SCR-<n>.json` を import して（`src/screens/` からは `../../docs/03-ui/mock-data/SCR-<n>.json`）`useMockState` に渡し、`values` の表示データを表示する。行の並び（画面仕様の識別名が `<行の並びの識別名>[].<項目の識別名>`）は、`values` の行の並びの識別名の配列を 1 行ずつ表示する
- 画面に `MockStatePicker`（`names`、`value`、`onChange` に `useMockState` の `names`、`state`、`setState`）を置き、評価者が `states` の状態を選べるようにする
- 選んだ状態の値を表示の初期値にし、受け入れ条件の操作（追加・完了・削除など）は値を画面の中で変える。状態の選択とモックデータは変えない
  - `useMockState` の `values` は、選んだ状態の表示データの写し。操作は `setValues` に新しい値を渡して変える（例: 追加は、行の並びに 1 行を足した配列を渡す）
  - 操作で `setState` を呼ばない。評価者が状態を選ぶと、`values` はその状態の表示データに戻る
- `src/mock/` は雛形の部品で、画面の実装では変えない（「雛形と core が持つファイル」）。型や関数が画面のモックデータに合わないときは、変えずに報告する
- モックの評価に使う事項（小項目 3-8 が、評価結果の「評価の方法」にそのまま写す）
  - 依存の導入: `npm ci`
  - モックの起動: `npm run dev`
  - 開く URL: http://localhost:5173
  - モックの状態の選び方: 画面の「モックの状態」の欄で選ぶ。状態の初期の表示に戻すときは、ページを再読み込みし、画面が複数あるときは評価する画面に移ってから、状態を選ぶ（同じ状態を選び直しても、操作で変えた表示は戻らない。再読み込みすると、最初の画面と先頭の状態に戻る）

### API の接続（段階 6）

- API の型は `npm run generate:api` で `src/api/schema.d.ts` に生成する。生成物の元は、先頭のコメントの `生成元: <リポジトリ> <コミット> <パス>` の行で確かめる（段階 6 の入力記録の 4-5 の行と同じなら作り直さない）
- `src/api/client.ts` に、要求のたびに `globalThis.fetch` を呼ぶクライアントを作り、画面はこのクライアントで API を呼ぶ:

  ```ts
  import createClient from "openapi-fetch";
  import { apiBaseUrl } from "../config.ts";
  import type { paths } from "./schema.d.ts";

  export const client = createClient<paths>({
    baseUrl: apiBaseUrl,
    fetch: (request) => globalThis.fetch(request),
  });
  ```

- 接続した画面からは、モックデータの import と `MockStatePicker` を外す
- エラー応答は、be の認証方式・エラー規約の形式で読み、画面仕様の表示で示す

## 4. 試験

- 単体試験は、対象と同じディレクトリに `<対象のファイル名>.test.tsx` で置く
- 受け入れ条件ごとに `it` を 1 つ書き、試験名を `US-<n>-AC<m>: <受け入れ条件の題>` にする
- 画面は Testing Library の `render` で描画し、`getByRole`・`getByLabelText` で探し、`@testing-library/user-event` で操作する
- 試験の中の API は `vi.stubGlobal("fetch", vi.fn(async () => Response.json(<応答の本文>, { status: <ステータス> })))` で置き換える。置き換えは試験ごとに元に戻る
- E2E のステップの定義は、playwright-bdd の `createBdd()` の `Given`・`When`・`Then` に、`.feature` の文をそのまま書く。`npm run e2e` は、MVP スライスで「含む」のストーリーの `.feature` を取り出し先（`.ccsdd/inputs/03/`）から読む

## 5. コマンド

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバ（http://localhost:5173） |
| `npm run lint` | lint と整形の検査（Biome） |
| `npm run format` | 整形と lint の自動修正 |
| `npm run typecheck` | 型検査 |
| `npm test` | 単体試験（試験名ごとの結果と開始時刻を出す） |
| `npm run build` | ビルド（`dist/`） |
| `npm run generate:api` | 入力記録の固定先を取り出し、API の型を生成する（段階 6 の入力記録があるとき） |
| `npm run e2e` | 入力記録の固定先を取り出し、BE と FE を起動して E2E を実行する（段階 6 の入力記録とステップの定義があるとき）。開始の日時（`E2E の開始:`）と試験ごとの結果を出す |

- コードを変えたら、lint、typecheck、test、build を合格させてからコミットする

## 6. ローカルでの起動

FE と BE は次の形で組み合わせる。`npm run e2e` もこの形で起動する。

| 対象 | 起動 | URL | 設定値 |
|---|---|---|---|
| FE | `npm ci` → `npm run dev` | http://localhost:5173 | `VITE_API_BASE_URL`: BE の URL（既定 `http://localhost:3000`） |
| BE（be リポジトリ） | `npm ci` → `npm start` | http://localhost:3000 | `PORT`: ポート（既定 `3000`）、`CORS_ORIGIN`: 許可する送り元（既定 `http://localhost:5173`） |

- BE のヘルスチェックは `GET /health`

## 7. 雛形と core が持つファイル

依存とビルド・試験・lint の設定、E2E と API の型の生成のコマンドは雛形が持ち、AI 設定と工程の資材は core が配る。変更は雛形（template-fe）か core へ Issue で依頼する。

- 雛形: `CLAUDE.md`、`package.json`、`package-lock.json`、`tsconfig.json`、`biome.json`、`vite.config.ts`、`playwright.config.ts`、`scripts/`、`src/mock/`、`src/test/setup.ts`、`.github/`
- core の配布物: `.claude/`、`.ccsdd/`（`runs/` と `inputs/` を除く）、`core.lock`
- 生成物と取り出した入力: `src/api/schema.d.ts`、`.ccsdd/inputs/`
