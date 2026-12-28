# template-fe

CCSDD エコシステム（Claude Code を前提にしたスペック駆動開発）の fe リポジトリの雛形。GitHub のテンプレートとして製品の fe リポジトリ（例: `todo-fe`）を作り、段階 3（UI 設計・モック）と段階 6（FE 接続・結合）を `claude -p` で進める。[core](https://github.com/k3-ccsdd-ecosystem/core) の配布物（`.ccsdd/`、`.claude/`、`core.lock`）、構成規約（`CLAUDE.md`）、アプリの骨組み（React + Vite + TypeScript）、依存とビルド・試験・lint の設定、成果物ディレクトリ、CI、ruleset の定義を持つ。

製品リポジトリでは、この README を、製品の説明とこの README の手順へのリンクだけを持つ製品の README に書き換え、`docs/decisions-local.md` を消す（「製品リポジトリの作り方」の 5）。

この README の構成:

1. 製品リポジトリの作り方
2. ディレクトリとファイル
3. CI と ruleset
4. core への追従
5. ライセンス

段階の進め方と判定は `.ccsdd/docs/` にある（段階ごとの手順は [`how-to/stages/`](./.ccsdd/docs/how-to/stages/)、段階に共通の操作は [`how-to/common.md`](./.ccsdd/docs/how-to/common.md)、段階ごとの小項目と書く範囲は [`reference/process/stages/`](./.ccsdd/docs/reference/process/stages/)、判定の流れと完了条件は [`reference/process/gates.md`](./.ccsdd/docs/reference/process/gates.md)、gate-checker の使い方は [`reference/tools/gate-checker.md`](./.ccsdd/docs/reference/tools/gate-checker.md)、ID は [`reference/process/ids.md`](./.ccsdd/docs/reference/process/ids.md)）。コードの置き場、書き方、コマンド、BE と組み合わせる起動の形は [CLAUDE.md](./CLAUDE.md)（構成規約）。雛形で置いた暫定の決定は [docs/decisions-local.md](./docs/decisions-local.md)（TF 系）。

## 1. 製品リポジトリの作り方

段階 3 の小項目 3-1 に当たり、人が行う。spec の GATE-2 の PR がマージされてから始める。core を配り直すときは core のクローンも使う（「core への追従」）。

前提（手順の前に、端末で確かめる。E2E のブラウザは手順の 7 で入れる）:

| 前提 | 確かめるコマンド | 期待する結果 |
|---|---|---|
| git | `git --version` | 版が出る |
| gh（組織の管理者のアカウントで認証済み） | `gh auth status` | `Logged in to github.com account <アカウント>` の行が出る |
| Node.js 24（24.15 以上） | `node --version` | `v24.15` 以上の 24 の版が出る |
| Claude Code（確かめた版: 2.1.195） | `claude --version` | `2.1.195 (Claude Code)` が出る |

- gh が認証されていなければ `gh auth login` で認証する
- Claude Code の確かめた版は、段階の起動（`run-stage.sh` と対話の入口）の動きを確かめた版。違う版でも使えるが、skill の読み込みや settings の読まれ方が違う動きに会ったら、版の差を疑う（core の L199）
- 利用者の `~/.claude/rules/` に、工程（段階の進め方、成果物の書き方、Issue・PR・コミットの決まり）と食い違う rule を置かない。配る settings は、利用者の `~/.claude/CLAUDE.md` と auto memory を段階の起動で読ませないが、利用者の `~/.claude/rules/` は除かない（core の L501）

1. GitHub のテンプレートからリポジトリを作り、clone してそのルートに移る。組織が Free プランなら、ruleset を使うために公開リポジトリにする（D12）。Web の画面から作ったときや clone していないときは `gh repo clone <組織>/<製品>-fe` で clone する:

   ```bash
   gh repo create <組織>/<製品>-fe --template k3-ccsdd-ecosystem/template-fe --public --clone
   cd <製品>-fe
   ```

2. 3-1 の仕上げに使う作業ブランチ `init/<製品>-fe` を、リモートの main から作る（TF16）:

   ```bash
   git fetch origin main
   git switch --no-track -c init/<製品>-fe origin/main
   ```

3. 雛形の main に合わせる。作ったリポジトリは作った時点の雛形の写しで、その後の雛形の更新（ci.yml、ruleset の定義、README など）は `core.lock` では分からない。差が無ければ次へ進む:

   ```bash
   git fetch https://github.com/k3-ccsdd-ecosystem/template-fe main
   git diff --stat HEAD FETCH_HEAD                         # 何も出なければ差は無い
   git restore --source=FETCH_HEAD --staged --worktree .   # 差があれば、この行と次の行で雛形の main に合わせる
   git commit -m "chore: 雛形 template-fe の main（$(git rev-parse --short FETCH_HEAD)）に合わせる"
   ```

4. ruleset、マージ後のブランチの自動削除、secret scanning と push protection、外部の貢献者の workflow の承認を適用する。テンプレートからの作成でコピーされるのはファイルで、ruleset とリポジトリの設定（`delete_branch_on_merge`、`security_and_analysis`、フォークからの PR の workflow の承認）は引き継がれない。作ったリポジトリのルートで実行する:

   ```bash
   gh api -X POST repos/<組織>/<製品>-fe/rulesets --input .github/rulesets/main.json
   gh api -X POST repos/<組織>/<製品>-fe/rulesets --input .github/rulesets/stage.json
   gh api repos/<組織>/<製品>-fe/rulesets --jq '.[].name'   # main と stage が出る
   gh api -X PATCH repos/<組織>/<製品>-fe -F delete_branch_on_merge=true --jq .delete_branch_on_merge   # true が出る
   gh api -X PATCH repos/<組織>/<製品>-fe -f 'security_and_analysis[secret_scanning][status]=enabled' -f 'security_and_analysis[secret_scanning_push_protection][status]=enabled' --jq '.security_and_analysis.secret_scanning.status, .security_and_analysis.secret_scanning_push_protection.status'   # enabled が 2 行出る
   gh api -X PUT repos/<組織>/<製品>-fe/actions/permissions/fork-pr-contributor-approval -f approval_policy=all_external_contributors
   gh api repos/<組織>/<製品>-fe/actions/permissions/fork-pr-contributor-approval --jq .approval_policy   # all_external_contributors が出る
   ```

5. 雛形から複製された LICENSE と docs/decisions-local.md を消し（`git rm LICENSE docs/decisions-local.md`）、README.md を製品の README に書き換える
6. 雛形の core が最新かを確かめる。2 つのコミットが違えば core が雛形より新しいので、「core への追従」の 2 と 4 の照合のコマンドで core の main を配り直す（TF27）。2 の `<版の core のコミット>` には、下のコマンドの 2 行目が出す core の main の先端（40 桁）を渡す:

   ```bash
   grep '"commit"' core.lock
   git ls-remote https://github.com/k3-ccsdd-ecosystem/core refs/heads/main
   ```

7. 依存と、E2E に使うブラウザ（Chromium）を入れる:

   ```bash
   npm ci
   npx playwright install chromium
   ```

8. 作った直後の状態を確かめる。`npm run e2e` と `npm run generate:api` は、段階 6 の入力記録が無いため、実行しない旨を表示して終わる（終了コード 0）のが正しい。gate-check は、段階 3 の成果物が無いため不合格（終了コード 1）になるのが正しい:

   ```bash
   npm run lint && npm run typecheck && npm test && npm run build
   npm run e2e
   npm run generate:api
   npm run dev   # http://localhost:5173 で空の画面、http://localhost:5173/src/mock/design/samples.html で雛形の既定の値の見本を表示する。Ctrl+C で止める
   node .ccsdd/gate-checker/dist/gate-check.mjs --stage 3 --root . --no-write
   CCSDD_DRY_RUN=1 bash .ccsdd/scripts/run-stage.sh 3 3-2 "<組織>/<製品>-spec"   # 起動するコマンドを表示する
   ```

9. 変更をコミットして push し、PR を作る。CI（「CI と ruleset」の表の「その他の PR」の列）の合格を確かめてマージする。CI の `gate-check` は、判定記録（`gates/gate-<n>.md`）のある段階と、判定の PR のその段階だけを検査する。作った直後はどちらも無いため、8 の手元の gate-check が不合格でも、CI の `gate-check` は段階を検査せずに合格する（ログに「判定記録（gates/gate-<n>.md）が無く、作業ブランチも stage-<n> ではないため、成果物と判定記録を検査しない」と出る）:

   ```bash
   git status --short                         # 変えたファイルが出る（LICENSE と docs/decisions-local.md の削除、README.md、配り直したときの .ccsdd/ .claude/ core.lock）
   git add -A
   git commit -m "chore: <製品>-fe を雛形から初期化する"
   git push -u origin init/<製品>-fe          # 「* [new branch] init/<製品>-fe -> init/<製品>-fe」が出る
   gh pr create --base main --head init/<製品>-fe --title "chore: <製品>-fe を雛形から初期化する" --body "雛形 template-fe から初期化する（3-1）"   # PR の URL が出る
   gh pr checks --watch                       # すべての検査が pass になって終わる（終了コード 0）
   gh pr merge --squash                       # 「Squashed and merged pull request」が出る
   ```
10. ローカルの main に切り替えて最新にし、2 の作業ブランチを消す（`git switch main` → `git pull --ff-only origin main` → `git branch -D init/<製品>-fe`）
11. 段階 3 を起動する: `bash .ccsdd/scripts/run-stage.sh 3 3-2 "<組織>/<製品>-spec"`。小項目の順序と引数は [`.ccsdd/docs/how-to/stages/stage-03.md`](./.ccsdd/docs/how-to/stages/stage-03.md) の「手順の表」、起動のしかたは [`.ccsdd/docs/how-to/common.md`](./.ccsdd/docs/how-to/common.md) の「ヘッドレスの起動」

- 1: この手順は template-fe の main の README で読む。作ったリポジトリの README には手順を残さない（5）
- 2: `stage-<n>` と `issue-<n>` は使わない。段階の作業ブランチと実装ブランチの名前で、ruleset `stage` の対象になり、CI がそれぞれ判定の PR と実装の PR として検査する（「CI と ruleset」）
- 3: `git restore --source` は、雛形の main に無いファイルを消して、雛形の main と同じ内容にする
- 4: secret scanning は push された秘密情報（トークンや鍵）を検出し、push protection はそれを含む push を拒否する。公開リポジトリは追加の契約なしで使える。設定の変更にはリポジトリの管理者の権限が要る（core の L234）
- 4: 外部の貢献者の承認は、リポジトリのメンバーでない人のフォークからの PR の workflow を、所有者が承認するまで動かさない設定（画面では Settings > Actions > General の「Require approval for all external contributors」。core の L306）
- 5: 製品リポジトリは LICENSE を置かない（全権利保留。D26）。消すのはルートの LICENSE だけで、輸入物 `.claude/skills/frontend-design/` のライセンスの写し（`LICENSE.txt`）は消さない（core の L177。「ライセンス」）。README.md と docs/decisions-local.md は雛形の説明。製品の README は手順を持たず（手順の写しは作った時点のもので古くなるため。core の L328）、次の 2 つだけを書く:
  - 製品の説明: 製品名と 1 文の説明。LICENSE を置かないこと
  - 手順へのリンク: template-fe の main の README（`https://github.com/k3-ccsdd-ecosystem/template-fe/blob/main/README.md`）の「1. 製品リポジトリの作り方」と「4. core への追従」。「製品リポジトリの作り方」で製品の作業に使う手順: 依存の導入（7）、ローカルでの起動（モックデータで動かすのは `npm run dev`、API に接続するのは `npm run dev:api`。BE と組み合わせる形は `CLAUDE.md` の「ローカルでの起動」）、段階の進め方（10・11）。雛形の暫定決定は template-fe の `docs/decisions-local.md` へのリンクにする
- 7: ブラウザは利用者ごとの置き場（Windows は `%LOCALAPPDATA%\ms-playwright`）に入る。Linux では、ブラウザが要るライブラリも `npx playwright install --with-deps chromium` で入れる（管理者の権限が要る）
- 8: `--no-write` を外すと `gates/gate-3.result.json` が書かれる。この結果はコミットしない
- 9: PR のタイトルは、ID の無い PR の形（`<type>: <要約>`。[`.claude/rules/git-issue-pr.md`](./.claude/rules/git-issue-pr.md)）
- 9: 3 で雛形の main に合わせたコミットがあれば、それも同じ PR に入る。変えたファイルが無ければ（`git status --short` が何も出さず、3 のコミットも無い）、コミットと PR を作らずに 10 へ進む
- 9: CI の結果は、PR の画面の検査の一覧（Checks）でも確かめられる。`gh pr checks --watch` は、PR を作った直後に「no checks reported」と出て終わることがある。そのときは数十秒おいて再び実行する。fail の検査があればマージせず、その検査の詳細（`gh pr checks` の出力の URL）を開いて直し、コミットして push する（push で PR が更新され、CI が再び動く）
- 9: main への PR は、ruleset `main` の必須チェックがすべて合格するまでマージできない
- 10: `run-stage.sh` は作業ツリーの `.claude/` の設定と skill で起動する。作業ブランチは、squash merge だと `git branch -d` では消えない（not fully merged）ため `-D` で消す。リモートの作業ブランチは自動削除で消え、その追跡ブランチは `git fetch --prune` で消える

## 2. ディレクトリとファイル

配置の意味は [`.ccsdd/docs/reference/process/common.md`](./.ccsdd/docs/reference/process/common.md) の「パスの書き方」にある製品リポジトリの配置と、この雛形の `CLAUDE.md` の「ディレクトリ」にある。この表は変更のしかたを示す。

| パス | 中身 | 変更のしかた |
|---|---|---|
| `src/` | アプリのコード | 実装ループが足す |
| `index.html`、`src/App.tsx`、`src/App.test.tsx`、`src/main.tsx`、`src/config.ts`、`src/env.d.ts` | アプリの骨組み（HTML の入口、起動、空の画面、設定値とその型）と、画面の単体試験 | 雛形が作り、実装ループが足すか直す（骨組み）。core への追従の PR では写さない（「core への追従」の 3 の注記） |
| `src/mock/`、`src/test/` | 雛形の部品（モックの状態の選択と初期の表示に戻す操作、動くモックのカラーモードの切り替え、モックと API の切り替え、API の呼び出しの結果と通信のエラーの文、`design/` の UI デザインの部品）、単体試験の準備 | 雛形に合わせる |
| `e2e/steps/` | E2E のステップの定義（ストーリーをまたいで共有するものは `shared/`） | 小項目 6-4 が作る |
| `docs/03-ui/`（`screens/`、`mock-data/`、`design-options/` を含む） | 段階 3 の成果物 | skill が作る |
| `docs/06-integration/` | 段階 6 の成果物 | skill が作る |
| `gates/` | 判定記録と機械チェックの結果 | skill と判定者 |
| `.ccsdd/` | core の配布物、実行記録（`runs/`）、入力の取り出し先（`inputs/`） | 手で変えない |
| `.claude/` | AI 設定 | 手で変えない |
| `core.lock` | 配布元の core のコミットとファイルの hash | 手で変えない |
| `CLAUDE.md` | 構成規約 | 雛形に合わせる |
| `package.json`、`package-lock.json`、`tsconfig.json`、`biome.json`、`vite.config.ts`、`playwright.config.ts` | 依存とビルド・試験・lint の設定 | 雛形に合わせる |
| `scripts/` | E2E（BE の起動し直しと前提のデータの値の読み込みを含む）、API の型の生成、トークン以外の色・寸法・書体の値の検査のコマンド | 雛形に合わせる |
| `.gitignore`、`.gitattributes` | git の除外と属性 | 雛形に合わせる |
| `.github/workflows/` | CI | 雛形に合わせる |
| `.github/rulesets/` | ruleset の定義 | 雛形に合わせる |
| `docs/decisions-local.md` | 雛形の暫定決定 | 製品リポジトリでは消す |
| `LICENSE` | 雛形のライセンス（MIT） | 製品リポジトリでは消す |

- `.ccsdd/`、`.claude/`、`core.lock` は core から配る。CI が手の変更を検出する（「CI と ruleset」）。直したい点は core へ Issue か PR を出す（D5）
- 骨組みは、HTML の入口（`index.html`）、起動（`src/main.tsx`）、空の画面（`src/App.tsx`）、設定値とその型（`src/config.ts`、`src/env.d.ts`）。雛形の部品は、モックデータの状態の選択とモックと API の切り替え（`src/mock/`）、UI デザインの部品（`src/mock/design/`）
  - `mock/` のモックと API の切り替え（`data-source.ts`）は、起動でデータの出所を決める（`npm run dev` と単体試験はモックデータ、`npm run dev:api`・ビルド・E2E は API）。段階 6 の接続の後も、モックの評価（段階 3 のやり直し）に `npm run dev` を使う。使い方は `CLAUDE.md` の「モックと API の切り替え」と「通信のエラー」
  - `mock/design/` は、デザイントークン（`docs/03-ui/design.dtcg.json` ほか）の読み込み、部品の型ごとのスタイル、見本（`samples.html`）、雛形の既定の値（`default.dtcg.json`、`default.dark.dtcg.json`）。デザイントークンのファイルが無くても、依存の導入・ビルド・試験・lint・起動が通る（雛形の既定の値で表示する）。使い方は `CLAUDE.md` の「見た目」
- `.gitignore` で、依存とビルド・E2E の出力、入力の取り出し先（`.ccsdd/inputs/`）、実行記録（`.ccsdd/runs/`）、秘密情報（`.env` 系）をコミットから外す
- 各ディレクトリの `.gitkeep` は、空のディレクトリを git に残すための空ファイル

## 3. CI と ruleset

| 名前 | 種類 | 内容 |
|---|---|---|
| `core-lock` | CI の job（actions の部品 `core-lock` を呼ぶ） | 配布物と `core.lock` の一致 |
| `gate-check` | CI の job（actions の部品 `gate-check` を呼ぶ） | 成果物と判定記録の検査、判定の後の成果物の変更の検査 |
| `stage-issues` | CI の job（actions の部品 `stage-issues` を呼ぶ） | 段階の実装の Issue がすべて閉じている |
| `pr-body` | CI の job（actions の部品 `pr-body` を呼ぶ） | 実装の PR の本文の検査 |
| `code-check` | CI の job | lint（トークン以外の色・寸法・書体の値の検査を含む）、型検査、単体試験、ビルド |
| `e2e` | CI の job | E2E |
| `close-issues` | CI の job（actions の部品 `close-issues` を呼ぶ） | 既定のブランチ以外へマージした PR の、本文の `Closes #<番号>` の Issue を閉じる |
| `main` | ruleset | 削除・force push の禁止、PR 必須、必須チェック |
| `stage` | ruleset | `stage-*` と `issue-*` の force push の禁止 |

- actions の部品: 部品を呼ぶ job の中の手順は [actions](https://github.com/k3-ccsdd-ecosystem/actions) の部品にあり、`.github/workflows/` が 40 桁のコミット SHA で固定して呼ぶ。workflow には、トリガー、権限、job の名前と条件、リポジトリの checkout だけが残る。部品の入力と版の上げ方は actions の README

PR の種類（[`reference/process/gates.md`](./.ccsdd/docs/reference/process/gates.md) の「PR ごとの検査」）ごとに動く job:

| job | 実装の PR | 判定の PR | その他の PR | main への push |
|---|---|---|---|---|
| `core-lock` | ○ | ○ | ○ | ○ |
| `gate-check` | 判定記録がある段階 | 判定記録がある段階と n | 判定記録がある段階 | 判定記録がある段階 |
| `stage-issues` | — | ○ | — | — |
| `pr-body` | ○ | — | — | — |
| `code-check` | ○ | ○ | ○ | ○ |
| `e2e` | ○ | ○ | ○ | ○ |

- PR の種類: 実装の PR は `issue-<番号>` から、判定の PR は `stage-<n>` から、その他の PR（初期化の `init/<製品>-fe`、core への追従など）はそれ以外のブランチから出る
- `core-lock`: `core.lock` の `commit` の core を取得し、その `scripts/sync-core.sh --check --type fe` で、`.ccsdd/` と `.claude/` の配布物（`runs/` と `inputs/` を除く）を `core.lock` と照合する
- `gate-check`: `node .ccsdd/gate-checker/dist/gate-check.mjs --pr-check --base <差分の起点> --branch <PR を出すブランチ> --github --root .` を実行する。main への PR では `--main` を足す。検査する段階（判定記録 `gates/gate-<n>.md` がある段階と、判定の PR ならその段階 n。どちらも無ければ検査しない）、失敗と警告の分け方、判定の後の成果物の変更の検査は gate-checker が決める（[`reference/tools/gate-checker.md`](./.ccsdd/docs/reference/tools/gate-checker.md) の「PR ごとの検査」）。入力記録の固定先は、認証情報なしで `https://github.com/<リポジトリ>.git` から取得する（TF19）
  - 差分の起点: PR では base の先端（`HEAD^1`。actions/checkout が取り出す `refs/pull/<番号>/merge` の 1 番目の親）、main への push では push の前のコミット。履歴を読むため、checkout は `fetch-depth: 0`
  - 失敗: PR が変えた段階（成果物の置き場か判定記録を変えた段階）と判定の PR の段階 n の不合格。main への PR が、判定記録のある段階の成果物を変え、判定記録を変えていないとき（判定の後の成果物の変更は再判定の PR でだけ main に入る）
  - 警告: PR が変えていない段階の不合格は失敗にせず、「再判定が要る段階」として、PR の注釈と実行の要約（Summary）に出す。警告に出た段階は再判定する（「core への追従」の 7）
- `stage-issues`: ラベル `stage-<n>` の開いている Issue が 0 件であることを確かめる
- `pr-body`: Issue（`issue-<番号>` の番号）を `gh issue view` で読み、Issue のラベル `stage-<n>` の段階で `gate-check --pr-body --issue` を実行する。workflow `pr-body` にあり、PR の本文を編集したときも動く（TF20）
- `code-check`: `npm ci` の後に `npm run lint`、`npm run typecheck`、`npm test`、`npm run build` を実行する。`npm run lint` は、Biome の後に、製品の画面のコードにトークン以外の色・寸法・書体の値が無いことを検査する（`scripts/check-design-values.ts`。決まりは `CLAUDE.md` の「見た目」）
- `e2e`: `docs/06-integration/inputs.md` と `e2e/steps/` のステップの定義（`.ts`）がそろうと、Chromium を入れて `npm run e2e` を実行する。そろうまでは実行せずに合格になる。`npm run e2e` は入力記録の固定先を取り出し、取り出せなければ、または MVP のストーリーの `.feature` か be が無ければ不合格になる（TF10、TF22）。FE は `npm run dev:api` で起動し、BE は取り出した be で `npm ci` を実行してから、シナリオごとにデータをメモリ上に置いて起動し直す（TF34）
- `close-issues`: 実装の PR（`issue-<n>` → `stage-<n>`）のマージで、本文の closing keywords（`Closes #<番号>` など）の Issue を閉じる。GitHub は既定のブランチ以外へのマージでは closing keywords で Issue を閉じない（TF13）
- 判定の PR（`stage-<n>` → main）は、判定者が判定記録の「人の判定」を書くまで `gate-check` が不合格になる。書いて CI が合格したら、判定者がマージコミットでマージする（GitHub の「Create a merge commit」）。squash と rebase では、判定記録の「対象」のコミットが main の履歴に残らず、以後の `gate-check` が不合格になる（core の L191）
- 実装の PR（作業ブランチ `stage-<n>` への PR も、判定の後の main への PR も）は、スカッシュでマージする（GitHub の「Squash and merge」）。実装ブランチのコミットだけが履歴から消え、判定記録の「対象」のコミット、Issue のクローズ、PR の検査は変わらない（core の L231）
- ruleset `main` の必須チェックは、PR で動く job のすべて（`core-lock`、`gate-check`、`stage-issues`、`pr-body`、`code-check`、`e2e`）。条件に当たらずに動かなかった job（skipped）は、GitHub が合格として扱う。承認の件数は 0（TF14）
- `stage-<n>` への実装の PR には必須チェックを置かない（作業ブランチには skill が直接 push する）。人が CI の合格を確かめてからマージし、判定の PR で同じ検査が必須になる
- `stage-<n>` と `issue-<n>` はマージ後に GitHub の自動削除（`delete_branch_on_merge`）で消える。ruleset `stage` は削除を禁止しない

## 4. core への追従

公開した版（core の [変更履歴](https://github.com/k3-ccsdd-ecosystem/core/blob/main/docs/reference/ecosystem/changelog.md) の 1 件）に上げるとき、製品の spec リポジトリの更新の Issue に書いた版で、上げる製品リポジトリごとに行う。版には、core の配布物と、雛形の変更（雛形の CI が呼ぶ actions の部品の版を含む）が入る。雛形を更新しても、既に作った製品リポジトリには届かない。手順と確かめ方（更新の Issue を作る入口と、閉じる出口を含む）は [`.ccsdd/docs/how-to/common.md`](./.ccsdd/docs/how-to/common.md) の「core への追従」、決まりは [`.ccsdd/docs/reference/process/common.md`](./.ccsdd/docs/reference/process/common.md) の「core への追従」にある。この節は、その手順の番号ごとに、fe で使うコマンドと写すファイルを示す。

1. 追従の作業ブランチを作る:

   ```bash
   git fetch origin main
   git switch --no-track -C chore/sync-core origin/main   # -C: 手元に前の作業ブランチが残っていても作り直す
   ```

2. core のクローンで、更新の Issue に書いた版の core のコミット（40 桁）を表示し、同じコミットを渡して配布スクリプトを実行する。雛形の種類（fe）は `core.lock` から読むので、`--type` は付けない:

   ```bash
   git fetch origin
   git switch --detach <版の core のコミット>   # 配布スクリプトも、版のものを使う
   scripts/sync-core.sh --target <製品リポジトリのパス> --ref <版の core のコミット>
   ```

3. 雛形から写すファイルを、更新の Issue に書いた版の template-fe のコミット（40 桁）から写す。写すのは、「ディレクトリとファイル」で変更のしかたが「雛形に合わせる」のパスのすべて。骨組みのファイルは、下の注記の例外を除いて写さない:

   ```bash
   git fetch https://github.com/k3-ccsdd-ecosystem/template-fe <版の template-fe のコミット>   # 40 桁。先頭 7 桁では取れない
   git restore --source=FETCH_HEAD --staged --worktree -- src/mock src/test CLAUDE.md package.json package-lock.json tsconfig.json biome.json vite.config.ts playwright.config.ts scripts .gitignore .gitattributes .github/workflows .github/rulesets
   git status --short   # 雛形と違っていたファイルだけが出る
   ```

4. 配布物を照合してコミットし、PR を作ってマージする。PR の本文に書く事項（core の前の版と新しい版、写した雛形のファイル、写す元の雛形の 40 桁のコミット）は、how-to の「core への追従」の 4 の注記にある。照合は、製品リポジトリで `git add .ccsdd .claude core.lock` を実行してから、core のクローンで行う:

   ```bash
   scripts/sync-core.sh --target <製品リポジトリのパス> --check   # 不一致 0 件
   ```

5. 段階の作業ブランチ `stage-<n>` に main を取り込む:

   ```bash
   git fetch origin
   git switch stage-<n>
   git merge --ff-only origin/stage-<n>   # リモートに stage-<n> があるときだけ。ローカルの stage-<n> をリモートに合わせる
   git merge --no-edit origin/main        # --no-edit: マージコミットのメッセージのエディタを開かない
   git push origin stage-<n>              # リモートに stage-<n> があるときだけ
   ```

6. コードの検査と、作り終えた小項目ごとの機械チェックを行う。不合格の小項目は `bash .ccsdd/scripts/run-stage.sh <n> <小項目 ID>` で起動し直す。コードが合わなくなった画面は、その画面の Issue を再び開いて（`gh issue reopen <番号> --comment "<直すこと>"`）実装ループを起動する:

   ```bash
   npm run lint && npm run typecheck && npm test && npm run build
   node .ccsdd/gate-checker/dist/gate-check.mjs --stage <n> --root . --subitem <小項目 ID>
   ```

7. 再判定する。判定の小項目に契機を渡して起動する:

   ```bash
   bash .ccsdd/scripts/run-stage.sh <n> <判定の小項目 ID> "契機: core への追従 <4 の PR の URL>"
   ```

8. 骨組みの取り込みが要れば、4 のマージの後に、番号の最も小さい ID の `SCR` の Issue（段階 3。API の呼び出し、通信のエラー、BE の URL の設定値に関わる処理は段階 6 の Issue）を再び開く:

   ```bash
   gh issue reopen <番号> --comment "雛形の骨組みの取り込み: <パス> <パス>"
   ```

9. 構成規約（`CLAUDE.md`）のコードの書き方の決まりが 4 の PR で変わったら、変わった決まりに合わない既にあるコードを持つ実装の Issue を再び開く（`gh issue reopen <番号> --comment "<直すこと>"`）

- 1: 4 で作業ブランチの push が拒否されたら（リモートに前の追従の作業ブランチが残っている）、進めずに所有者に報告する
- 3: 一部だけを写さない（例: `package.json` だけを写して `package-lock.json` を写さないと、`npm ci` が失敗する）。fe の部品は、次の組み合わせで動く
  - UI デザインの部品: `src/mock/`（`design/` を含む）、`scripts/design-values.ts`、`scripts/check-design-values.ts`、`package.json`（`lint` と `check:design`）、`CLAUDE.md`。写した後の `npm run lint` が、既にある画面のコードのトークン以外の色・寸法・書体の値を見つけることがある。その画面の Issue を再び開いて実装ループで直す（6）
  - 段階 6 の接続の部品（モックと API の切り替え、通信のエラー、E2E の BE の起動し直しと前提のデータ、動くモックのカラーモードの切り替え）: `src/mock/`、`scripts/`、`package.json`（`dev:api`）、`vite.config.ts`、`playwright.config.ts`、`CLAUDE.md`。モックデータの import と `MockStatePicker` を外して接続した画面は、モックと API の切り替えの形に直す（その画面の Issue を再び開いて実装ループで直す）
- 3: 骨組みのファイル（「ディレクトリとファイル」で変更のしかたが「骨組み」のファイル）は、製品に無くても写さない。例外は 2 つ
  - 実装ループがまだ骨組みを変えていない製品（`stage-3` のラベルの Issue が 1 件も無い）では、骨組みのファイルを雛形の版で置き換える
  - 雛形が持つファイルが、製品に無い骨組みのファイルを import するときは、その骨組みのファイルだけを写す。その試験のファイルは写さない
- 3: 段階 9 の計装の依存（`@newrelic/browser-agent`）は雛形の `package.json` と `package-lock.json` にあり、製品はこの 2 つを写して受け取る。製品で依存を足さない（`CLAUDE.md` の「計装」）
- 3: 写した `.github/rulesets/` の定義（`main.json`、`stage.json`）が変わったら、所有者が、追従の PR のマージの後に、ruleset を適用し直す
  - ruleset の ID: `gh api 'repos/<組織>/<製品>-fe/rulesets?includes_parents=false' --jq '.[] | [.id, .name] | @tsv'` の、名前が定義のファイルの名前（`main`、`stage`）と同じ行の ID
  - 適用: `gh api -X PUT repos/<組織>/<製品>-fe/rulesets/<ID> --input .github/rulesets/<名前>.json`
  - 追従の PR のマージの前に適用すると、足した必須チェックの job を持たない workflow の PR が、報告されない必須チェックを待って止まる
- 4 のマージの後: 手元のクローンを main の最新にする（`git switch main` → `git pull --ff-only origin main`。作業ブランチを表示したままなら `git fetch origin main:main`）。`gh pr diff <4 の PR の番号> --name-only` に `package-lock.json` があれば、`npm ci` で依存を入れ直してから、6 の検査と小項目の起動を行う。実装ループと手元の試験は手元の `node_modules` で動き、入れ直さないと追従で足された依存を読めないため（core の L397）
- 5: 作業ブランチで雛形の部品（`src/mock/` など）が変わっていると、`git merge` が競合する。雛形の版（main の側）で解決する（`git checkout --theirs -- <パス>` → `git add <パス>` → `git commit --no-edit`）
- 段階 3 のユーザー評価（3-8）の途中（評価結果を作った後、結果を渡す前）に追従すると、評価結果の作り直しが要り、評価をやり直すことがある。追従は、評価の前（3-8 を結果なしで起動する前）か、GATE-3 の判定の後に行う（[`.ccsdd/docs/reference/process/stages/stage-03.md`](./.ccsdd/docs/reference/process/stages/stage-03.md) の「ユーザー評価」）
- `core-lock` は `core.lock` の版の sync-core で照合する。`.github/workflows/` は、core を雛形と同じ版以降に配り直してから写す
- 製品の README は写さない。手順の写しを持つ製品は、追従の PR のマージの後に、README を「製品リポジトリの作り方」の 5 の形に直す PR を別に出す（追従の PR は配布物と雛形から写すファイルだけを変える）
- 雛形（template-fe）自身も同じ手順で更新する。ただし、更新の Issue は作らず、2 の `<版の core のコミット>` には [core の保守の「版の公開」](https://github.com/k3-ccsdd-ecosystem/core/blob/main/docs/how-to/maintain.md) で決まる core のコミットを渡し、3（雛形から写す）と 5〜9 は行わない。写す元が雛形自身で、雛形は段階の成果物と作業ブランチを持たないため

## 5. ライセンス

この雛形の [LICENSE](./LICENSE)（MIT、`Copyright (c) 2026 k3-ccsdd-ecosystem`）は雛形のファイルに適用される。製品リポジトリは LICENSE を置かない（全権利保留。D26）。テンプレートから作ると LICENSE もコピーされるので、「製品リポジトリの作り方」の 5 で消す。

`.claude/skills/frontend-design/` は輸入物（core が skills-vendored を経て無改変で取り込み、sync-core で配る外部の skill）で、雛形の LICENSE（MIT）の対象の外。輸入物のライセンス（Apache-2.0）に従う。ライセンスの写し（`.claude/skills/frontend-design/LICENSE.txt`）は輸入物と一緒に配られ、製品リポジトリを作るときにも消さない（core の L177）。出所とライセンスは [core の保守の「輸入物の取り込み」](https://github.com/k3-ccsdd-ecosystem/core/blob/main/docs/how-to/maintain.md)
