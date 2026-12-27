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
| ブラウザエージェント | @newrelic/browser-agent（依存は雛形が持つ。コードは段階 9 の計装の依頼を受けて書く。「計装」） |

- 使うライブラリは上の表のものだけにする。足すときは雛形（template-fe）へ Issue を出す

## 2. ディレクトリ

| パス | 置くもの |
|---|---|
| `src/main.tsx` | エントリ |
| `src/App.tsx` | 画面の切り替え |
| `src/screens/SCR-<n>.tsx` | 画面（画面仕様 1 つに 1 ファイル） |
| `src/components/<コンポーネント名>.tsx` | コンポーネント一覧のコンポーネント |
| `src/mock/` | モックデータの状態の選択と初期の表示に戻す操作、動くモックのカラーモードの切り替え（`useMockState`、`MockStatePicker`）、モックと API の切り替え（`data-source.ts`）、API の呼び出しの結果と通信のエラーの文（`request.ts`） |
| `src/mock/design/` | UI デザインの部品（デザイントークンの読み込み、部品の型ごとのスタイル `parts.ts`・`parts.css`、カラーモードの切り替え `scheme.ts`、見本 `samples.html`、雛形の既定の値 `default.dtcg.json`・`default.dark.dtcg.json`） |
| `src/api/client.ts` | API クライアント |
| `src/api/schema.d.ts` | API の型（`npm run generate:api` の生成物） |
| `src/config.ts`、`src/env.d.ts` | 設定値と、その型 |
| `e2e/steps/US-<n>.ts` | E2E のステップの定義（ストーリー 1 つに 1 ファイル） |
| `e2e/steps/shared/<名前>.ts` | E2E の、ストーリーをまたいで共有するステップの定義と関数（前提のデータの登録など）と、ステップの間で引き継ぐ値のフィクスチャ（`world.ts`） |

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
- 画面仕様の「状態ごとの見え方」の行は、その条件のときだけ、要素に見え方を作る指定を当てる。部品の型のクラス（`part`）はそのまま当て、雛形の部品（`parts.css`、`parts.ts`）を変えない
  - 部品の状態で表せる見え方は、その状態で作る（例: 「チェックが入る」は `<input type="checkbox" checked={todo.done} />`）
  - それ以外は、要素の `style` に、条件のときだけ指定を渡す。線の種類などはキーワードで書き、色・寸法・書体はトークンの名前を `designVar` で参照する:

    ```tsx
    <span className={part("本文")} style={todo.done ? { textDecoration: "line-through" } : undefined}>
      {todo.todoTitle}
    </span>
    ```

  - `textDecoration` には線の種類（`line-through`、`underline` など）だけを書き、色を書かない
  - 画面の CSS ファイルを作らない。単体試験の環境（jsdom）は CSS ファイルの規則を要素に当てないため、試験で見え方の指定を確かめられない（「試験」）
- レイアウトの余白・幅・色・書体は、デザイントークンの名前を `designVar` で参照する（例: `style={{ display: "flex", gap: designVar("space.md") }}`）。名前は `space.xs`〜`space.xl`、`color.<名前>`、`font.family`、`font.size.body`、`font.size.heading`、`radius`（`src/mock/design/names.ts`）
- 値は採用したデザイントークン（`docs/03-ui/design.dtcg.json`。無ければ雛形の既定）から入る。デザイン指示書のダークモードが要で、採用したダークモードのファイルがあれば、製品の画面は利用者の環境（OS やブラウザ）のカラーモード（`prefers-color-scheme`）に従い、暗いときにダークモードになる。動くモックの「モックのカラーモード」（「モック（段階 3）」）は評価のための部品で、API に接続する起動では出ず、URL の `scheme` も読まない
- コードに、トークン以外の色・寸法・書体の値を書かない。`npm run lint` が検査する（`npm run check:design` で単独でも動く）
  - 対象: `src/` の `.ts`、`.tsx`、`.js`、`.jsx`、`.css`。雛形の部品（`src/mock/`）、単体試験の準備（`src/test/`）、型の宣言（`*.d.ts`）、単体試験（`*.test.*`）を除く
  - 見つける値: 16 進数の色（`#fff` など）、色の関数（`rgb(`、`hsl(`、`oklch(`、`color(` など）、色を取るプロパティ（線の指定の `text-decoration` を含む）の色の名前（`color: "red"`、`textDecoration: "line-through red"` など）、単位の付いた寸法（`8px`、`1rem`、`50%` など）、style の寸法のプロパティの数（`marginTop: 8` など。React は px にする）、書体の指定（`fontFamily: "…"`、CSS の `font-family` と `font`）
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
  - カラーモードを切り替える欄の名前: 画面の「モックの状態」の横の「モックのカラーモード」（ライトモード、ダークモード。製品の画面がダークモードを持つとき（デザイン指示書のダークモードが要で、採用したダークモードのファイルがあるとき）だけ出る。選ぶ前は利用者の環境のカラーモード。選んだカラーモードは URL の `scheme` に残り、再読み込みしても変わらない）
- `MockStatePicker` は「モックのカラーモード」を中に持つ。画面には `MockStatePicker` だけを置く
- デザインの選択に使う事項（小項目 3-3 が、デザイン方針の「案の見方と選び方」にそのまま写す。依存の導入と見本の起動のコマンドは、上のモックの評価に使う事項と同じ）
  - 見本の起動: `npm run dev`
  - 見本を開く URL: http://localhost:5173/src/mock/design/samples.html
  - 案を切り替える欄の名前: 見本の上の「見本の案」（採用したもの、案 1〜n。ファイルがある案だけを選べる。デザイントークンのファイルが無ければ「雛形の既定」だけ）
  - カラーモードを切り替える欄の名前: 見本の上の「見本のカラーモード」（ライトモード、ダークモード。デザイン指示書のダークモードが要で、ダークモードのファイルがある案を選んだときだけ出る）
- 「モックの状態」の欄、「初期の表示に戻す」、「モックのカラーモード」、「見本の案」と「見本のカラーモード」は、製品のデザイントークンを使わない決まった見た目（黒の破線の枠と灰色の背景）で、製品の画面と見分けられる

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

- エラー応答は、be の認証方式・エラー規約の形式で読み、画面仕様の表示で示す

#### モックと API の切り替え

接続の後も、モックデータで画面を動かせるようにする（段階 3 をやり直すときのモックの評価に使う）。

- データの出所は起動で決まる。コードは `isMock()`（`src/mock/data-source.ts`）で分ける

  | 起動 | データの出所 |
  |---|---|
  | `npm run dev`（モックの評価に使う事項の「モックの起動」） | モックデータ |
  | `npm test`（単体試験） | モックデータ |
  | `npm run dev:api` | API（`VITE_API_BASE_URL`） |
  | `npm run build`、`npm run e2e` | API |

- 接続した画面からも、モックデータの import、`useMockState`、`MockStatePicker` を消さない。画面を、表示データを受け取って描く部分と、表示データを用意する部分（モックデータの部分と API の部分）に分け、画面の関数は `isMock()` でどちらかを返す:

  ```tsx
  import mockData from "../../docs/03-ui/mock-data/SCR-1.json";
  import { isMock } from "../mock/data-source.ts";
  import { MockStatePicker } from "../mock/MockStatePicker.tsx";
  import { useMockState } from "../mock/useMockState.ts";

  export function SCR1() {
    return isMock() ? <SCR1Mock /> : <SCR1Api />;
  }

  function SCR1Mock() {
    const { names, state, setState, values, setValues } = useMockState(mockData);
    return (
      <>
        <MockStatePicker names={names} value={state} onChange={setState} />
        <SCR1View todos={values.todos} onAdd={(todo) => setValues({ ...values, todos: [...values.todos, todo] })} />
      </>
    );
  }

  function SCR1Api() {
    // API を呼んで表示データを用意し、SCR1View に渡す（「通信のエラー」）
  }
  ```

- 受け入れ条件の操作は、モックデータの部分では段階 3 のとおり値を画面の中で変え、API の部分では API を呼ぶ
- API の部分の単体試験は、試験の初めに `vi.stubEnv("VITE_DATA_SOURCE", "api")` を呼ぶ（試験ごとに元に戻る）。モックデータの部分の試験は段階 3 のまま残す

#### 通信のエラー

画面仕様の「通信のエラー」の行ごとに、通信が失敗したときの表示を出す。

- API は `request`（`src/mock/request.ts`）で呼ぶ。応答が無いとき（`fetch` の失敗）も例外を投げず、失敗を返す。エラー応答はステータスによらず失敗:

  ```tsx
  import { failureMessage, request } from "../mock/request.ts";

  const result = await request(() => client.POST("/todos", { body }));
  if (!result.ok) {
    setAddError(failureMessage("追加")); // 応答が無い: result.reason === "no-response"。エラー応答: "error-response"（result.status、result.error）
    return;
  }
  ```

- 表示が core の既定（出所が「core の既定」）なら、`failureMessage("<操作>")`（「<操作>できませんでした」。操作は画面仕様の行の語）の文を、`role="alert"` と `part("違反時の表示")` を当てた要素で、契機の要素の近く（表示データを読むときは表示データを置く領域）に出す。出所が受け入れ条件かストーリーなら、その表示を出す
- 成功したら、その契機の通信のエラーの表示を消す

## 4. 試験

- 単体試験は、対象と同じディレクトリに `<対象のファイル名>.test.tsx` で置く
- 受け入れ条件ごとに `it` を 1 つ書き、試験名を `US-<n>-AC<m>: <受け入れ条件の題>` にする
- 画面仕様の「状態ごとの見え方」の行ごとに `it` を 1 つ書き、試験名を `状態ごとの見え方: <要素>（<条件>）`（要素と条件は画面仕様の語のまま）にする。その条件の表示データで画面を表示し（「モックの状態」を選ぶか、画面の操作で）、要素が見え方を作る状態（部品の状態か `style` の値）を持つことを確かめる:

  ```tsx
  it("状態ごとの見え方: ToDo 一覧（ToDo が完了）", async () => {
    render(<SCR1 />);
    await userEvent.selectOptions(screen.getByLabelText("モックの状態"), "完了した ToDo がある");
    expect(screen.getByText("牛乳を買う").style.textDecoration).toBe("line-through");
    expect((screen.getByRole("checkbox", { name: "牛乳を買う" }) as HTMLInputElement).checked).toBe(true);
  });
  ```

  - `style` の値は要素の `style` のプロパティで読む。トークンを当てた値は `designVar` の値と比べる（例: `expect(el.style.color).toBe(designVar("color.text-subtle"))`）
  - 描画の結果（線が見えること）と `getComputedStyle` は確かめない（jsdom は描画せず、CSS ファイルの規則を当てない）
- 画面は Testing Library の `render` で描画し、`getByRole`・`getByLabelText` で探し、`@testing-library/user-event` で操作する
- 試験の中の API は `vi.stubGlobal("fetch", vi.fn(async () => Response.json(<応答の本文>, { status: <ステータス> })))` で置き換える。置き換えは試験ごとに元に戻る
- E2E のステップの定義は、playwright-bdd の `Given`・`When`・`Then`（取り方は「E2E のステップの定義と前提のデータ」）に、`.feature` の文をそのまま書く。`npm run e2e` は、MVP スライスで「含む」のストーリーの `.feature` を取り出し先（`.ccsdd/inputs/03/`）から読む

### E2E のステップの定義と前提のデータ

- 置き場: ストーリーのステップは `e2e/steps/US-<n>.ts`。2 つ以上のストーリーで使うステップの定義と関数は `e2e/steps/shared/<名前>.ts`（例: `e2e/steps/shared/todos.ts`）に置き、`US-<n>.ts` から import する。同じ文のステップを 2 か所で定義しない（playwright-bdd が失敗にする）
- ステップの間で引き継ぐ値: 同じシナリオの Given・When・Then の間で引き継ぐ値（Given で登録したデータ、When で操作した対象、操作の前の件数など）は、Playwright のフィクスチャ `world` に置く。`world` は `e2e/steps/shared/world.ts` の 1 つのファイルで定義し、このファイルが playwright-bdd の `test` を `extend` して `world` を足し、`createBdd(test)` の `Given`・`When`・`Then` を export する。雛形にこのファイルは無く、値の型は製品ごとに決める:

  ```ts
  import { test as base, createBdd } from "playwright-bdd";

  /** シナリオ内でステップ間に引き継ぐ値 */
  export type World = {
    /** Given で BE に登録したやることの名前 */
    seededTitles: string[];
    /** 操作の前のやることの件数 */
    beforeCount: number;
  };

  export const test = base.extend<{ world: World }>({
    // biome-ignore lint/correctness/noEmptyPattern: Playwright のフィクスチャは第 1 引数の分割代入を要する
    world: async ({}, use) => {
      await use({ seededTitles: [], beforeCount: 0 });
    },
  });

  export const { Given, When, Then } = createBdd(test);
  ```

- ステップの定義のファイル（`e2e/steps/US-<n>.ts` と、`world.ts` のほかの `e2e/steps/shared/<名前>.ts`）は、`Given`・`When`・`Then` を `e2e/steps/shared/world.ts` から import し、`createBdd()` を呼ばない。`world` はシナリオごとに作り直されるので、値をモジュールの変数に置かない
- E2E の FE は `npm run dev:api` で API に接続して動く。BE は、シナリオごとに雛形が起動し直す（`scripts/e2e-hooks.ts`）。BE のデータはメモリ上にあり、シナリオの初めは空
- 前提のデータ（Given が表す状態のデータ）は、Given のステップで BE の API に登録する。値と件数は、画面仕様の「状態」でその受け入れ条件を出所に持つ状態の、モックデータの値を `mockState("<画面>", "<状態>")`（`scripts/e2e-data.ts`）で読んで使う。BE の URL は `BE_URL`（`scripts/e2e-backend.ts`）:

  ```ts
  import { expect } from "@playwright/test";
  import { BE_URL } from "../../scripts/e2e-backend.ts";
  import { mockState } from "../../scripts/e2e-data.ts";
  import { Given } from "./shared/world.ts";

  Given("やることが 3 件ある", async ({ request, world }) => {
    const { todos } = mockState("SCR-1", "3 件ある") as { todos: { todoTitle: string }[] };
    for (const todo of todos) {
      const response = await request.post(`${BE_URL}/todos`, { data: { todoTitle: todo.todoTitle } });
      expect(response.ok()).toBe(true);
    }
    world.seededTitles = todos.map((todo) => todo.todoTitle);
  });
  ```

- 登録は契約（openapi.yaml）にある操作だけで行い、BE のデータを直接書かない。モックデータの値のうち、登録の要求の項目に無い値（BE が決める識別子や日時など）は送らない

## 5. コマンド

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバ。画面はモックデータで動く（http://localhost:5173。見本は http://localhost:5173/src/mock/design/samples.html） |
| `npm run dev:api` | 開発サーバ。画面は API に接続して動く（http://localhost:5173。BE は別に起動する） |
| `npm run lint` | lint と整形の検査（Biome）と、トークン以外の色・寸法・書体の値の検査（`npm run check:design`） |
| `npm run check:design` | トークン以外の色・寸法・書体の値の検査（「見た目」） |
| `npm run format` | 整形と lint の自動修正 |
| `npm run typecheck` | 型検査 |
| `npm test` | 単体試験（試験名ごとの結果と開始時刻を出す） |
| `npm run build` | ビルド（`dist/`） |
| `npm run generate:api` | 入力記録の固定先を取り出し、API の型を生成する（段階 6 の入力記録があるとき） |
| `npm run e2e` | 入力記録の固定先を取り出し、FE を `npm run dev:api` で起動し、シナリオごとに BE を起動し直して E2E を実行する（段階 6 の入力記録とステップの定義があるとき）。開始の日時（`E2E の開始:`）と試験ごとの結果を出す |

- コードを変えたら、lint、typecheck、test、build を合格させてからコミットする

## 6. ローカルでの起動

FE と BE は次の形で組み合わせる。`npm run e2e` もこの形で起動する。

| 対象 | 起動 | URL | 設定値 |
|---|---|---|---|
| FE | `npm ci` → `npm run dev:api` | http://localhost:5173 | `VITE_API_BASE_URL`: BE の URL（既定 `http://localhost:3000`） |
| BE（be リポジトリ） | `npm ci` → `npm start` | http://localhost:3000 | `PORT`: ポート（既定 `3000`）、`CORS_ORIGIN`: 許可する送り元（既定 `http://localhost:5173`） |

- BE のヘルスチェックは `GET /health`
- `npm run e2e` は、BE を `DATABASE_PATH=:memory:`（データをメモリ上に置く）で起動する。E2E の前に、ポート 3000 と 5173 で何も動いていないことを確かめる（BE が動いていると E2E は失敗にする）

## 7. 計装

New Relic のブラウザエージェントで画面を計測するための決まり。エージェントの依存（`@newrelic/browser-agent`）は雛形が `package.json` と `package-lock.json` に持ち、製品は雛形への追従で受け取る。infra の段階 9 の計装の依頼の Issue（9-4）を受けた実装ループが書くのはコードだけで、依頼を受けていない製品は計装のコードを書かない。

| 受け持つリポジトリ | 持つこと |
|---|---|
| fe | ブラウザエージェントを入口のファイルの先頭で、ビルド時の値から初期化する。値が無いビルドでは初期化しない |
| infra | ブラウザのアプリと、その値をデプロイの workflow が fe のビルドの環境変数に渡すこと |

| ビルド時の値 | 内容 |
|---|---|
| `VITE_NEW_RELIC_APPLICATION_ID` | ブラウザのアプリの ID（`info.applicationID`） |
| `VITE_NEW_RELIC_LICENSE_KEY` | ブラウザ用のライセンスキー（`info.licenseKey`）。配信物に入る公開の値 |

- 初期化: `src/main.tsx` の先頭（画面の描画の前）で、`@newrelic/browser-agent/loaders/browser-agent` の `BrowserAgent` を、`info.applicationID` と `info.licenseKey` を渡して作る。値は `src/config.ts` で読み、型を `src/env.d.ts` に書く
- 値が無いビルド: 2 つの値のどちらかが無ければ（手元、E2E、CI）初期化しない。`npm run dev`、`npm run dev:api`、`npm test`、`npm run build`、`npm run e2e` は、値が無くても計装を入れる前と同じに動いて合格する
- New Relic のアカウント ID（`accountID`）と `trustKey` を渡さず、`loader_config` を使わない。アカウント ID は、公開の配信物に入ると秘匿できない（core の L336）
- 値をコードに書かない。値はデプロイの workflow がビルドの環境変数で渡す
- 依存: 実装ループは `package.json` と `package-lock.json` を変えず、依存を導入しない（core の L95）。`@newrelic/browser-agent` は雛形の実行時の依存（`dependencies`）に版を固定してあり、製品は core への追従で雛形から写すこの 2 つのファイルで受け取る。初期化のコードが無ければ、ビルドの出力に入らない

## 8. 雛形と core が持つファイル

依存とビルド・試験・lint の設定、E2E と API の型の生成のコマンドは雛形が持ち、AI 設定と工程の資材は core が配る。変更は雛形（template-fe）か core へ Issue で依頼する。

- 雛形のリポジトリ: https://github.com/k3-ccsdd-ecosystem/template-fe
- 雛形: `CLAUDE.md`、`package.json`、`package-lock.json`、`tsconfig.json`、`biome.json`、`vite.config.ts`、`playwright.config.ts`、`scripts/`、`src/mock/`、`src/test/`、`.gitignore`、`.gitattributes`、`.github/`
- 雛形が骨組みを作り、実装ループが足すか直す: `index.html`、`src/App.tsx`、`src/App.test.tsx`、`src/main.tsx`、`src/config.ts`、`src/env.d.ts`（core への追従の PR では写さない。取り込みは、Issue を再び開いた実装ループが行う）
- core の配布物: `.claude/`、`.ccsdd/`（`runs/` と `inputs/` を除く）、`core.lock`
- 生成物と取り出した入力: `src/api/schema.d.ts`、`.ccsdd/inputs/`
