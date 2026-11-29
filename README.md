# template-fe

CCSDD エコシステム（Claude Code を前提にしたスペック駆動開発）の fe リポジトリの雛形。GitHub のテンプレートとして製品の fe リポジトリ（例: `todo-fe`）を作り、段階 3（UI 設計・モック）と段階 6（FE 接続・結合）を進める。構成規約（`CLAUDE.md`）、アプリの骨組み（React + Vite + TypeScript）、依存とビルド・試験・lint の設定、成果物ディレクトリ、CI、ruleset の定義を持つ。

製品リポジトリでは、この README を製品の README に書き換え、`docs/decisions-local.md` を消す（1 節の 5）。

この README の構成:

1. 製品リポジトリの作り方
2. ディレクトリとファイル
3. CI と ruleset
4. ライセンス

コードの置き場、書き方、コマンド、BE と組み合わせる起動の形は [CLAUDE.md](./CLAUDE.md)（構成規約）にある。雛形で置いた暫定の決定は [docs/decisions-local.md](./docs/decisions-local.md)（TF 系）。

## 1. 製品リポジトリの作り方

段階 3 の小項目 3-1 に当たり、人が行う。前提は git、gh（組織の管理者で認証済み）、Node.js 24（24.15 以上）。

1. GitHub のテンプレートからリポジトリを作り、clone してそのルートに移る。組織が Free プランなら、ruleset を使うために公開リポジトリにする（D12）:

   ```bash
   gh repo create <組織>/<製品>-fe --template k3-ccsdd-ecosystem/template-fe --public --clone
   cd <製品>-fe
   ```

2. 3-1 の仕上げに使う作業ブランチ `init/<製品>-fe` を、リモートの main から作る（TF16）:

   ```bash
   git fetch origin main
   git switch --no-track -c init/<製品>-fe origin/main
   ```

3. 雛形の main に合わせる。作ったリポジトリは作った時点の雛形の写しで、その後の雛形の更新は届かない。差が無ければ次へ進む:

   ```bash
   git fetch https://github.com/k3-ccsdd-ecosystem/template-fe main
   git diff --stat HEAD FETCH_HEAD                         # 何も出なければ差は無い
   git restore --source=FETCH_HEAD --staged --worktree .   # 差があれば、この行と次の行で雛形の main に合わせる
   git commit -m "chore: 雛形 template-fe の main（$(git rev-parse --short FETCH_HEAD)）に合わせる"
   ```

4. ruleset とマージ後のブランチの自動削除を適用する。テンプレートからの作成でコピーされるのはファイルで、ruleset とリポジトリの設定（`delete_branch_on_merge`）は引き継がれない。作ったリポジトリのルートで実行する:

   ```bash
   gh api -X POST repos/<組織>/<製品>-fe/rulesets --input .github/rulesets/main.json
   gh api -X POST repos/<組織>/<製品>-fe/rulesets --input .github/rulesets/stage.json
   gh api repos/<組織>/<製品>-fe/rulesets --jq '.[].name'   # main と stage が出る
   gh api -X PATCH repos/<組織>/<製品>-fe -F delete_branch_on_merge=true --jq .delete_branch_on_merge   # true が出る
   ```

5. 雛形から複製された LICENSE と docs/decisions-local.md を消し（`git rm LICENSE docs/decisions-local.md`）、README.md を製品の README に書き換える
6. 依存と、E2E に使うブラウザ（Chromium）を入れる:

   ```bash
   npm ci
   npx playwright install chromium
   ```

7. 作った直後の状態を確かめる。`npm run e2e` と `npm run generate:api` は、段階 6 の入力記録が無いため、実行しない旨を表示して終わる（終了コード 0）のが正しい:

   ```bash
   npm run lint && npm run typecheck && npm test && npm run build
   npm run e2e
   npm run generate:api
   npm run dev   # http://localhost:5173 で空の画面を表示する。Ctrl+C で止める
   ```

8. 変更をコミットして push し、PR を作る。CI（`code-check`、`e2e`）の合格を確かめてマージする
9. ローカルの main に切り替えて最新にし、2 の作業ブランチを消す（`git switch main` → `git pull --ff-only origin main` → `git branch -D init/<製品>-fe`）

- 1: この手順は template-fe の main の README で読む。作ったリポジトリの README は作った時点の写しで、古いことがある
- 2: `stage-<n>` と `issue-<n>` は使わない。段階の作業ブランチと実装ブランチの名前で、ruleset `stage` の対象になる
- 3: `git restore --source` は、雛形の main に無いファイルを消して、雛形の main と同じ内容にする
- 5: 製品リポジトリは LICENSE を置かない（全権利保留。D26）。README.md と docs/decisions-local.md は雛形の説明。製品の README は、この README を次のように書き換えて作る:
  - 冒頭: 製品名と 1 文の説明。雛形の暫定決定は template-fe の `docs/decisions-local.md` へのリンクにする
  - 1 節: 依存の導入（この節の 6）と、ローカルでの起動（`npm run dev`。BE と組み合わせる形は `CLAUDE.md` の 6 節）
  - 2〜4 節: 2 節の表から `docs/decisions-local.md` と `LICENSE` の行を除き、4 節は LICENSE を置かないことだけにする
- 6: ブラウザは利用者ごとの置き場（Windows は `%LOCALAPPDATA%\ms-playwright`）に入る。Linux では、ブラウザが要るライブラリも `npx playwright install --with-deps chromium` で入れる（管理者の権限が要る）
- 8: PR のタイトルは、ID の無い PR の形（`<type>: <要約>`）
- 9: 作業ブランチは、squash merge だと `git branch -d` では消えない（not fully merged）ため `-D` で消す。リモートの作業ブランチは自動削除で消え、その追跡ブランチは `git fetch --prune` で消える

## 2. ディレクトリとファイル

| パス | 中身 | 変更のしかた |
|---|---|---|
| `index.html`、`src/` | アプリのコード | 実装ループが足す |
| `e2e/steps/` | E2E のステップの定義 | 小項目 6-4 が作る |
| `docs/03-ui/`（`screens/`、`mock-data/` を含む） | 段階 3 の成果物 | skill が作る |
| `docs/06-integration/` | 段階 6 の成果物 | skill が作る |
| `gates/` | 判定記録と機械チェックの結果 | skill と判定者 |
| `CLAUDE.md` | 構成規約 | 雛形に合わせる |
| `package.json`、`package-lock.json`、`tsconfig.json`、`biome.json`、`vite.config.ts`、`playwright.config.ts` | 依存とビルド・試験・lint の設定 | 雛形に合わせる |
| `scripts/` | E2E と API の型の生成のコマンド | 雛形に合わせる |
| `.github/workflows/` | CI | 雛形に合わせる |
| `.github/rulesets/` | ruleset の定義 | 雛形に合わせる |
| `docs/decisions-local.md` | 雛形の暫定決定 | 製品リポジトリでは消す |
| `LICENSE` | 雛形のライセンス（MIT） | 製品リポジトリでは消す |

- `src/` の骨組みは、空の画面（`App.tsx`）、設定値（`config.ts`）、モックデータの状態の選択（`mock/`）。置き場の規約は `CLAUDE.md` の 2 節
- `.gitignore` で、依存とビルド・E2E の出力、入力の取り出し先（`.ccsdd/inputs/`）、実行記録（`.ccsdd/runs/`）、秘密情報（`.env` 系）をコミットから外す
- 各ディレクトリの `.gitkeep` は、空のディレクトリを git に残すための空ファイル

## 3. CI と ruleset

| 名前 | 種類 | 内容 |
|---|---|---|
| `code-check` | CI の job | lint、型検査、単体試験、ビルド |
| `e2e` | CI の job | E2E |
| `close-issues` | CI の job | 既定のブランチ以外へマージした PR の、本文の `Closes #<番号>` の Issue を閉じる |
| `main` | ruleset | 削除・force push の禁止、PR 必須、必須チェック |
| `stage` | ruleset | `stage-*` と `issue-*` の force push の禁止 |

- `code-check`: `npm ci` の後に `npm run lint`、`npm run typecheck`、`npm test`、`npm run build` を実行する
- `e2e`: `docs/06-integration/inputs.md` と `e2e/steps/` のステップの定義（`.ts`）がそろうと、Chromium を入れて `npm run e2e` を実行する。そろうまでは実行せずに合格になる。`npm run e2e` は、取り出し先に `.feature`（`.ccsdd/inputs/03/<リポジトリ>/docs/02-ux/stories/`）と be（`.ccsdd/inputs/06/<リポジトリ>/`）が無ければ不合格になる（TF10）
- `close-issues`: 実装の PR（`issue-<n>` → `stage-<n>`）のマージで、本文の closing keywords（`Closes #<番号>` など）の Issue を閉じる。GitHub は既定のブランチ以外へのマージでは closing keywords で Issue を閉じない（TF13）
- ruleset `main` の必須チェックは `code-check` と `e2e`。承認の件数は 0（TF14）
- `stage-<n>` と `issue-<n>` はマージ後に GitHub の自動削除（`delete_branch_on_merge`）で消える。ruleset `stage` は削除を禁止しない

## 4. ライセンス

この雛形の [LICENSE](./LICENSE)（MIT、`Copyright (c) 2026 k3-ccsdd-ecosystem`）は雛形のファイルに適用される。製品リポジトリは LICENSE を置かない（全権利保留。D26）。テンプレートから作ると LICENSE もコピーされるので、1 節の 5 で消す。
