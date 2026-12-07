# 構成規約（fe）

この fe リポジトリのコードの書き方。段階 3 のモックと段階 6 の接続の実装ループ、段階 6 の E2E のステップの定義は、この規約に従う。段階 3 のデザイン方針（3-3）と評価結果（3-8）は、この規約の「モック（段階 3）」の事項を写す。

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
| `src/mock/` | モックデータの状態の選択と初期の表示に戻す操作（`useMockState`、`MockStatePicker`） |
| `src/mock/design/` | UI デザインの部品（デザイントークンの読み込み、部品の型ごとのスタイル `parts.ts`・`parts.css`、見本 `samples.html`、雛形の既定の値 `default.dtcg.json`・`default.dark.dtcg.json`） |
| `src/api/client.ts` | API クライアント |
| `src/api/schema.d.ts` | API の型（`npm run generate:api` の生成物） |
| `src/config.ts`、`src/env.d.ts` | 設定値と、その型 |
| `e2e/steps/US-<n>.ts` | E2E のステップの定義（ストーリー 1 つに 1 ファイル） |

- 成果物は `docs/`、判定記録は `gates/` に置かれる。コードは上の表の場所に置く
- `src/mock/design/` は、デザイントークン（`docs/03-ui/design.dtcg.json`、`docs/03-ui/design-options/option-<n>.dtcg.json` と、それぞれの `.dark.dtcg.json`）、デザイン指示書、デザイン方針を読む。ファイルが無いときと読めない名前は、雛形の既定の値で表示する

## 3. 書き方

- コンポーネントは関数で書き、名前付きで export する。コンポーネントの名前とファイル名は、コンポーネント一覧の名前（PascalCase）にする
- 画面仕様の表示データの識別名は、英語の lowerCamelCase（例: `todoTitle`）で画面の中で一意にする。モックデータの JSON のキーとコードの変数・props に同じ名前を使う
- 相対パスの import に拡張子（`.ts`、`.tsx`）を付ける
- 型の除去で消せる構文だけを使う（enum と namespace の代わりに、ユニオン型とオブジェクト）
- 画面の切り替えは `src/App.tsx` の状態（`useState`）で行う
- 操作と入力は、役割の分かる要素（`button`、`label` を付けた `input` など）で作る

### 見た目

- 要素に、画面仕様の「要素」の「見た目」の部品の型のクラスを、`part` で当てる。部品の型の名前は画面仕様の値のまま渡す（見出し、本文、主な操作、ほかの操作、注意を要する操作、文字の入力、選ぶ入力、一覧の行、違反時の表示）:

  ```tsx
  import { designVar, part } from "../mock/design/parts.ts";

  <h1 className={part("見出し")}>今日のやること</h1>
  <button type="button" className={part("主な操作")}>追加する</button>
  <ul style={{ margin: 0, padding: 0 }}>
    <li className={part("一覧の行")}>{todo.todoTitle}</li>
  </ul>
  ```

- 部品の型のスタイル（使うトークンと、フォーカス・無効・違反時の見た目）は雛形の部品（`src/mock/design/parts.css`）にあり、画面で上書きしない。フォーカスの枠は `:focus-visible` で出る
- 入力の違反時は、入力の要素に `aria-invalid="true"` と `aria-describedby`（違反時の表示の要素の `id`）を付け、違反時の表示の要素に `part("違反時の表示")` を当てる
- レイアウトの余白・幅・色・書体は、デザイントークンの名前を `designVar` で参照する（例: `style={{ display: "flex", gap: designVar("space.md") }}`）。名前は `space.xs`〜`space.xl`、`color.<名前>`、`font.family`、`font.size.body`、`font.size.heading`、`radius`（`src/mock/design/names.ts`）
- 値は採用したデザイントークン（`docs/03-ui/design.dtcg.json`。無ければ雛形の既定）から入る。デザイン指示書のダークモードが要で、採用した暗い配色のファイルがあれば、利用者の環境（OS やブラウザ）の配色が暗いときに暗い配色になる
- コードに、トークン以外の色・寸法・書体の値を書かない。`npm run lint` が検査する（`npm run check:design` で単独でも動く）
  - 対象: `src/` の `.ts`、`.tsx`、`.js`、`.jsx`、`.css`。雛形の部品（`src/mock/`）、単体試験の準備（`src/test/`）、型の宣言（`*.d.ts`）、単体試験（`*.test.*`）を除く
  - 見つける値: 16 進数の色（`#fff` など）、色の関数（`rgb(`、`hsl(`、`oklch(`、`color(` など）、色を取るプロパティの色の名前（`color: "red"` など）、単位の付いた寸法（`8px`、`1rem`、`50%` など）、style の寸法のプロパティの数（`marginTop: 8` など。React は px にする）、書体の指定（`fontFamily: "…"`、CSS の `font-family` と `font`）
  - 書いてよい値: `0`（単位の有無を問わない）、`100%`、単位の無い数（`flex`、`lineHeight`、`zIndex`、`opacity` など）、`fr`、時間（`ms`、`s`）、角度（`deg`）、`var(…)` と `designVar`、キーワード（`auto`、`none`、`inherit`、`transparent`、`currentColor` など）
  - コメントの中の値は検査しない。文字列の中の `#123` のような 3・4・6・8 桁の 16 進数は、色でなくても見つける（画面の文はモックデータに書く）

### モック（段階 3）

- 画面は `docs/03-ui/mock-data/SCR-<n>.json` を import して（`src/screens/` からは `../../docs/03-ui/mock-data/SCR-<n>.json`）`useMockState` に渡し、`values` の表示データを表示する。行の並び（画面仕様の識別名が `<行の並びの識別名>[].<項目の識別名>`）は、`values` の行の並びの識別名の配列を 1 行ずつ表示する
- 画面に `MockStatePicker`（`names`、`value`、`onChange` に `useMockState` の `names`、`state`、`setState`）を置き、評価者が `states` の状態を選び、初期の表示に戻せるようにする
- 選んだ状態の値を表示の初期値にし、受け入れ条件の操作（追加・完了・削除など）は値を画面の中で変える。状態の選択とモックデータは変えない
  - `useMockState` の `values` は、選んだ状態の表示データの写し。操作は `setValues` に新しい値を渡して変える（例: 追加は、行の並びに 1 行を足した配列を渡す）
  - 操作で `setState` を呼ばない。評価者が状態を選ぶと、`values` はその状態の表示データに戻る
- `src/mock/` は雛形の部品で、画面の実装では変えない（「雛形と core が持つファイル」）。型や関数が画面のモックデータに合わないときは、変えずに報告する
- モックの評価に使う事項（小項目 3-8 が、評価結果の「評価の方法」にそのまま写す）
  - 依存の導入: `npm ci`
  - モックの起動: `npm run dev`
  - 開く URL: http://localhost:5173
  - モックの状態の選び方: 画面の「モックの状態」の欄で選ぶ。状態の初期の表示に戻すときは、欄の横の「初期の表示に戻す」を押す（同じ状態を選び直しても、操作で変えた表示は戻らない。「初期の表示に戻す」は、選んでいる状態の表示データに戻し、画面は移らない）
- デザインの選択に使う事項（小項目 3-3 が、デザイン方針の「案の見方と選び方」にそのまま写す。依存の導入と見本の起動のコマンドは、上のモックの評価に使う事項と同じ）
  - 見本の起動: `npm run dev`
  - 見本を開く URL: http://localhost:5173/src/mock/design/samples.html
  - 案を切り替える欄の名前: 見本の上の「見本の案」（採用したもの、案 1〜n。ファイルがある案だけを選べる。デザイントークンのファイルが無ければ「雛形の既定」だけ）
  - 配色を切り替える欄の名前: 見本の上の「見本の配色」（明るい配色、暗い配色。デザイン指示書のダークモードが要で、暗い配色のファイルがある案を選んだときだけ出る）
- 「モックの状態」の欄、「初期の表示に戻す」、「見本の案」と「見本の配色」は、製品のデザイントークンを使わない決まった見た目（黒の破線の枠と灰色の背景）で、製品の画面と見分けられる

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
| `npm run dev` | 開発サーバ（http://localhost:5173。見本は http://localhost:5173/src/mock/design/samples.html） |
| `npm run lint` | lint と整形の検査（Biome）と、トークン以外の色・寸法・書体の値の検査（`npm run check:design`） |
| `npm run check:design` | トークン以外の色・寸法・書体の値の検査（「見た目」） |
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
