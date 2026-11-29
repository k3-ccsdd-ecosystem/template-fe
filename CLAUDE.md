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
- 相対パスの import に拡張子（`.ts`、`.tsx`）を付ける
- 型の除去で消せる構文だけを使う（enum と namespace の代わりに、ユニオン型とオブジェクト）
- 画面の切り替えは `src/App.tsx` の状態（`useState`）で行う
- 操作と入力は、役割の分かる要素（`button`、`label` を付けた `input` など）で作る

### モック（段階 3）

- 画面は `docs/03-ui/mock-data/SCR-<n>.json` を import して `useMockState` に渡し、選んでいる状態の表示データを表示する
- 画面に `MockStatePicker` を置き、評価者が状態を選べるようにする。画面の操作で状態が変わるときは `setState` を呼ぶ
- 表示データはモックデータから読む

### API の接続（段階 6）

- `npm run generate:api` で `src/api/schema.d.ts` を作る
- `src/api/client.ts` で `createClient<paths>({ baseUrl: apiBaseUrl })`（openapi-fetch。`apiBaseUrl` は `src/config.ts`）を作り、画面はこのクライアントで API を呼ぶ
- 接続した画面からは、モックデータの import と `MockStatePicker` を外す
- エラー応答は、be の認証方式・エラー規約の形式で読み、画面仕様の表示で示す

## 4. 試験

- 単体試験は、対象と同じディレクトリに `<対象のファイル名>.test.tsx` で置く
- 受け入れ条件ごとに `it` を 1 つ書き、試験名を `US-<n>-AC<m>: <受け入れ条件の題>` にする
- 画面は Testing Library の `render` で描画し、`getByRole`・`getByLabelText` で探し、`@testing-library/user-event` で操作する
- E2E のステップの定義は、playwright-bdd の `createBdd()` の `Given`・`When`・`Then` に、`.feature` の文をそのまま書く。`.feature` は取り出し先（`.ccsdd/inputs/03/`）から読まれる

## 5. コマンド

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバ（http://localhost:5173） |
| `npm run lint` | lint と整形の検査（Biome） |
| `npm run format` | 整形と lint の自動修正 |
| `npm run typecheck` | 型検査 |
| `npm test` | 単体試験 |
| `npm run build` | ビルド（`dist/`） |
| `npm run generate:api` | API の型の生成（段階 6 の入力記録があるとき） |
| `npm run e2e` | E2E（段階 6 の入力記録とステップの定義があるとき） |

- コードを変えたら、lint、typecheck、test、build を合格させてからコミットする

## 6. ローカルでの起動

FE と BE は次の形で組み合わせる。`npm run e2e` もこの形で起動する。

| 対象 | 起動 | URL | 設定値 |
|---|---|---|---|
| FE | `npm run dev` | http://localhost:5173 | `VITE_API_BASE_URL`: BE の URL（既定 `http://localhost:3000`） |
| BE（be リポジトリ） | `npm ci` → `npm start` | http://localhost:3000 | `PORT`: ポート（既定 `3000`）、`CORS_ORIGIN`: 許可する送り元（既定 `http://localhost:5173`） |

- BE のヘルスチェックは `GET /health`

## 7. 雛形が持つファイル

依存とビルド・試験・lint の設定、E2E と API の型の生成のコマンドは雛形が持つ。変更は雛形（template-fe）へ Issue で依頼する。

- `CLAUDE.md`、`package.json`、`package-lock.json`、`tsconfig.json`、`biome.json`、`vite.config.ts`、`playwright.config.ts`
- `scripts/`、`src/test/setup.ts`
- `.github/`
- 生成物と取り出した入力: `src/api/schema.d.ts`、`.ccsdd/inputs/`
