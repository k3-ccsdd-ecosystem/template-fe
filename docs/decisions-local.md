# template-fe の暫定決定

template-fe v0.1 の構築で、管理リポジトリの決定事項（D 系）、core の暫定決定（core の `docs/decisions-local.md`、L 系）、template-spec の暫定決定（T 系）に書かれていない部分を埋めた暫定の決定。拒否・変更する場合は、該当する番号を挙げて管理リポジトリの Issue に積む。

この文書は、GitHub のテンプレートから作った製品リポジトリにもコピーされる。製品リポジトリでは消してよい。

この文書の構成:

1. 技術
2. 骨組みと書き方
3. ローカルでの起動、E2E、API の型の生成
4. CI
5. ruleset
6. ライセンスと製品リポジトリの作成
7. core の配布物

表の「関連」は関係する上位の決定、「見直し」は決定を見直す時期。理由は各表の下に番号ごとに書く。

## 1. 技術

| # | 決定 | 関連 | 見直し |
|---|---|---|---|
| TF1 | 画面は React 19 + Vite 8 + TypeScript 5.9。単体試験は Vitest 4 + Testing Library + jsdom、lint と整形は Biome 2 | D13、D29 | 依存の定期更新時 |
| TF2 | API の型は openapi-typescript で生成し、要求は openapi-fetch で送る | D29 | 段階 6 の縦断の後 |
| TF3 | E2E は Playwright（Chromium だけ）と playwright-bdd | D29 | 段階 6 の縦断の後 |
| TF4 | 依存は版を固定して入れ、`package-lock.json` をコミットする | D13 | 依存の定期更新時 |

- TF1: 版は作成時の各ツールの最新の安定版。TypeScript は、openapi-typescript 7.13.0 の peerDependencies（`typescript: ^5.x`）に合わせて 5 系にする。Vitest は D13 の 4 系（core と同じ 4.1.12）にする。jsdom は Testing Library で画面を描画する DOM の環境で、31 系は Node.js 24.15 以上を求めるため、`package.json` の `engines` を `>=24.15` にする
- TF2: openapi-typescript は型だけを生成する。依存の導入は AI に許可しない（L95）ため、生成した `paths` を型引数に取って要求を送る部品を雛形に置く。openapi-fetch は openapi-typescript と同じプロジェクトの部品
- TF3: ブラウザを 1 つにして、CI と手元のブラウザの導入をそろえる。playwright-bdd は `.feature` から Playwright の試験を生成し、Scenario のタグ（`@US-<n>-AC<m>`）を試験のタグにする
- TF4: 雛形から作った製品リポジトリで、CI と手元が同じ版で動く

## 2. 骨組みと書き方

| # | 決定 | 関連 | 見直し |
|---|---|---|---|
| TF5 | 画面の切り替えは、ルーティングのライブラリを使わず、`src/App.tsx` の状態で行う | — | URL で画面を開く必要が出たとき |
| TF6 | モックの画面は、モックデータの JSON を import して `useMockState` で状態を持ち、`MockStatePicker` で評価者が状態を選ぶ。`useMockState` は選んだ状態の表示データの写しを返し、画面の操作は `setValues` でその値を変える（状態の選択とモックデータは変えない） | L77、L110 | 段階 3 のモック評価の後 |
| TF7 | 相対パスの import に拡張子を付け（Biome の `useImportExtensions`）、型の除去で消せる構文だけを使う（TypeScript の `erasableSyntaxOnly`） | — | — |
| TF25 | 画面仕様の表示データの識別名は、英語の lowerCamelCase で画面の中で一意にする | — | 段階 3 の縦断の後 |
| TF26 | 試験の出力は試験名ごと（Vitest の verbose）にし、`npm run e2e` は開始の日時を出す | — | — |

- TF5: 依存を増やさない。画面遷移（3-3 の「遷移」）は状態の切り替えで再現でき、E2E は利用者と同じく最初の画面から操作する
- TF6: L77 の「動くモックはこのファイルを読み込み、評価者が状態を選べる」の最小の形。JSON を import すると表示データの識別名が型になり、画面とモックデータの食い違いを型検査で見つけられる。件数の変わる操作は決まった状態の切り替えで表せないため、状態は表示の初期値にし、操作の結果は画面の中で作る（L110）。状態を選んだときに値を初期値へ戻す処理は部品に置き、画面ごとに書かない。写しにするのは、画面が値を書き換えてもモックデータと初期値が変わらないようにするため
- TF7: `scripts/` は Node.js が型の除去で直接実行し、拡張子の無い import を解決しない。`src/` も同じ書き方にそろえる
- TF25: 3-3 は識別名を「構成規約の命名」で付ける（core の ccsdd-ui-mock skill）。モックデータの JSON のキー、コードの変数、be のデータモデルの属性とスキーマの項目（4-3、4-5）に同じ名前を通す
- TF26: 試験名ごとの合否と開始時刻（`Start at`）、E2E の開始の日時（`E2E の開始:`）を、試験結果と E2E 結果の「実行日時」と「結果」に転記できるようにする

## 3. ローカルでの起動、E2E、API の型の生成

| # | 決定 | 関連 | 見直し |
|---|---|---|---|
| TF8 | FE は http://localhost:5173 で起動し、BE の URL を設定値 `VITE_API_BASE_URL`（既定 `http://localhost:3000`）で受け取る | L97 | 段階 8 で本番の構成との差が問題になったとき |
| TF9 | E2E は、取り出した be で `npm ci` → `npm start`（`PORT=3000`、`CORS_ORIGIN=http://localhost:5173`）、FE で `npm run dev` を起動し、1 ワーカーで実行する | L97 | 段階 6 の縦断の後 |
| TF10 | `npm run e2e` は、段階 6 の入力記録とステップの定義がそろうまでは実行せずに合格にする。そろった後に、取り出し先に `.feature` か be が無ければ不合格にする | L91 | 段階 6 の縦断の後 |
| TF11 | `npm run generate:api` は、段階 6 の入力記録が無ければ生成しない。生成物 `src/api/schema.d.ts` はコミットし、Biome の対象から外す | L91 | 段階 6 の縦断の後 |
| TF22 | `npm run e2e` と `npm run generate:api` は、`gate-check --stage 6 --export-inputs .ccsdd/inputs` で入力記録の固定先を取り出し、取り出し先を入力記録の行のリポジトリとパスから決める。E2E は、MVP スライスで「含む」のストーリーの `.feature` だけを実行する | L75、L91 | 段階 6 の縦断の後 |
| TF23 | API の型の生成物の先頭に、段階 6 の入力記録の 4-5 の行から `生成元: <リポジトリ> <コミット> <パス>` を書く | L91 | 段階 6 の縦断の後 |
| TF24 | API クライアントは要求のたびに `globalThis.fetch` を呼び、試験は `vi.stubGlobal` で `fetch` を置き換え、Vitest の `unstubGlobals` で試験ごとに戻す | — | 段階 6 の縦断の後 |

- TF8: 5173 は Vite の開発サーバの既定のポート。BE の値は template-be の構成規約と同じ（L97）
- TF9: BE の起動の完了は `GET /health` の応答で待つ。BE のデータを試験の間で共有するため、並列にしない。ポートが使われていれば起動を失敗にし、別の版の BE や FE で試験しない
- TF10: core の `docs/gates.md` の「PR ごとの検査」の「E2E: 段階 6 の入力記録と E2E の試験コードがあるとき」。6-3 の実装の PR では、ステップの定義がまだ無い。そろった後に入力が欠けると、試験が 0 件で合格になるため不合格にする
- TF11: 6-3 は、生成物の有無で生成するかを決める。生成物はコードから import し、型検査とビルドに要る。整形は openapi-typescript の出力のままにする
- TF22: 取り出し先に別の版の残りがあっても、入力記録の版だけを読む。取り出した `.feature` には MVP の外のストーリーも入り、そのステップの定義が無いと bddgen が不合格にする。段階 6 で扱うのは MVP の範囲（L75）
- TF23: 取り出し先にはコミットが残らない（gate-check の `--export-inputs`）。6-3 は、生成物の元のコミットが入力記録の 4-5 のコミットと違うときだけ作り直す（core の ccsdd-implement skill）
- TF24: openapi-fetch は `createClient` のときの `fetch` を使い続けるため、試験で置き換えるには要求のたびに読む。置き換えた応答で、応答とエラー応答の表示を確かめられる

## 4. CI

| # | 決定 | 関連 | 見直し |
|---|---|---|---|
| TF12 | CI は workflow `ci` の job `core-lock`、`gate-check`、`stage-issues`、`code-check`、`e2e` と、workflow `pr-body` の job `pr-body`。actions は SHA で固定する | D12、T4 | — |
| TF13 | 既定のブランチ以外へマージした PR の、本文の closing keywords の Issue を、workflow `close-issues` が閉じる | L84 | 条件付き auto-merge（D12、v0.2） |
| TF19 | `core-lock` は `sync-core.sh --check --type fe`、`gate-check` は template-spec と同じ段階の決め方（T6）、`stage-issues` は判定の PR でラベル `stage-<n>` の開いている Issue を数える。checkout は認証情報を残さず、入力記録の固定先は認証情報なしで取得する | T6、T12、L89 | 製品リポジトリを非公開にするとき |
| TF20 | 実装の PR の本文の検査は、本文の編集でも動く workflow `pr-body` で行う。段階は Issue のラベル `stage-<n>` から決め、Issue は GITHUB_TOKEN（`issues: read`）の `gh issue view` で読む | L85 | — |

- TF12: job 名は ruleset の必須チェックの名前になる（TF14）。`e2e` は、TF10 の条件に当たらなければブラウザを入れずに合格で終わる。actions は template-spec と同じ版
- TF13: GitHub は、既定のブランチ以外へのマージでは closing keywords で Issue を閉じない。closing keywords は GitHub と同じ語（close、fix、resolve の活用形）にする。既定のブランチ（main）へのマージは GitHub に任せる
- TF19: 組織のリポジトリは公開（D12）で、固定先は認証情報なしで取得できる。checkout の認証情報を `.git/config` に残すと、`npm ci` で動く依存のスクリプトと、E2E が取り出した be の `npm ci` から読めてしまう
- TF20: PR の本文は人と AI が PR の画面で直すことがあり、push をせずに検査し直す。base のブランチでは段階が決まらない（段階の判定の後に届いた Issue は main への PR。L84）。Issue のファイルは、gate-check が求める `gh issue view <番号> --json number,title,body` の出力

## 5. ruleset

| # | 決定 | 関連 | 見直し |
|---|---|---|---|
| TF14 | `main`: 削除と force push の禁止、PR 必須（承認 0 件）、必須チェック（`core-lock`、`gate-check`、`stage-issues`、`pr-body`、`code-check`、`e2e`）。`stage`: `stage-*` と `issue-*` の force push の禁止 | T7〜T10、L84 | 判定者が複数になったとき |

- TF14: template-spec の T7〜T10 と同じ形。実装ブランチ `issue-<n>` も force push を禁止する（L84）。ruleset の名前と定義のファイル名は template-spec と同じにし、適用の手順をそろえる
  - 必須チェックは PR で動く job のすべて。条件に当たらずに動かなかった job（skipped）は GitHub が合格として扱う（core の `docs/gates.md` の「PR ごとの検査」）

## 6. ライセンスと製品リポジトリの作成

| # | 決定 | 関連 | 見直し |
|---|---|---|---|
| TF15 | 雛形の LICENSE は MIT（`Copyright (c) 2026 k3-ccsdd-ecosystem`）。製品リポジトリは LICENSE を置かず、作成時（3-1）に消す | D26、T11 | — |
| TF16 | 3-1 の仕上げは、リモートの main から作る作業ブランチ `init/<製品>-fe` で行い、PR でマージする | D12、T13 | — |
| TF27 | 製品リポジトリの作成時（3-1）に、`core.lock` の `commit` が core の main と違えば、core の main を配り直す | T14 | core が版のタグを付けたとき |

- TF15: テンプレートから作ると LICENSE もコピーされる。製品リポジトリは全権利保留とする（D26）
- TF16: main は PR 必須（TF14）。`stage-<n>` と `issue-<n>` は段階の作業ブランチと実装ブランチの名前のため使わない
- TF27: template-spec の T14 と同じ。配り直した版で CI が合格することは 3-1 の PR で確かめる

## 7. core の配布物

| # | 決定 | 関連 | 見直し |
|---|---|---|---|
| TF17 | 雛形の配布物は、core の main のコミットから `sync-core.sh --type fe` で配る | T1、L90 | core が版のタグを付けたとき |
| TF18 | `.gitignore` のビルド出力は `/dist/`（ルートだけ）にし、Biome の対象から `.ccsdd` と `.claude` を外す | L22、L90 | — |

- TF17: template-spec の T1 と同じ。種類は `core.lock` の `type` に残り、2 回目からは省ける
- TF18: `dist/` は配布物の `.ccsdd/gate-checker/dist/` も git から外し、`sync-core --check` が index に無い配布物として不合格にする。配布物は手で変えないため、整形と lint の対象にしない
