<div align="center">

<img alt="" src="https://raw.githubusercontent.com/mickey-ichi/backlog-bridge/main/assets/icon.png" width="104">

# backlog-bridge

**複数の Backlog（Nulab）スペースを同時に扱う CLI と MCP サーバー。人にも AI エージェントにも。**

[![npm](https://img.shields.io/npm/v/backlog-bridge)](https://www.npmjs.com/package/backlog-bridge)
[![downloads](https://img.shields.io/npm/dm/backlog-bridge)](https://www.npmjs.com/package/backlog-bridge)
[![CI](https://github.com/mickey-ichi/backlog-bridge/actions/workflows/ci.yml/badge.svg)](https://github.com/mickey-ichi/backlog-bridge/actions/workflows/ci.yml)
[![provenance](https://img.shields.io/badge/npm-provenance-2f6bff)](https://www.npmjs.com/package/backlog-bridge#provenance)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/mickey-ichi/backlog-bridge/badge)](https://scorecard.dev/viewer/?uri=github.com/mickey-ichi/backlog-bridge)
[![license](https://img.shields.io/npm/l/backlog-bridge)](LICENSE)

[npm](https://www.npmjs.com/package/backlog-bridge) ·
[変更履歴](CHANGELOG.md) ·
[Claude Code](docs/claude-code.md) ·
[Codex](docs/codex.md) ·
[セキュリティ](SECURITY.md)

[English](README.md) · [Tiếng Việt](README.vi.md) · **日本語**

</div>

- **`backlog-bridge`** — 接続済みのどのスペースでも、課題・コメント・検索・アクティビティを 1 つの CLI で読み書きできます。
  Backlog の URL を貼るだけで、対応するスペースと API キーを自動で選びます。
- **`backlog-bridge sync`** — 2 つの Backlog プロジェクト間の一方向同期（例：お客様の Backlog ↔ 社内の Backlog）。
- **エージェント対応** — Claude Code・Codex 向けプラグイン、Claude Desktop 拡張、あらゆるクライアント向けの MCP サーバー、
  Claude Code・Codex・Cursor 向けスキル（`AGENTS.md`、`.agents/skills/`）を同梱。
  公式の Backlog MCP サーバーは 1 スペースにしか接続できませんが、本ツールは接続した数だけ扱えます。

実行時の依存パッケージはありません。macOS / Linux では Node.js **22.18 以上**が必要です。Windows では npm でインストールします（方法 A）。

> CLI のメッセージは英語です。

## インストール

**方法 A — npm：**

```bash
npm install -g backlog-bridge
backlog-bridge setup
```

特定のバージョン：`npm install -g backlog-bridge@0.1.10`。未リリースの `main` を GitHub から：
`npm install -g --install-links github:mickey-ichi/backlog-bridge`（`--install-links` は npm 10 が一時クローンへのリンクではなく
本体をコピーするため）。リリースノート：[CHANGELOG.md](CHANGELOG.md)。

**方法 B — git clone**（更新は `git pull`）：

```bash
git clone https://github.com/mickey-ichi/backlog-bridge.git ~/.backlog-bridge
~/.backlog-bridge/bin/backlog-bridge setup        # ~/.local/bin/backlog-bridge を作成
```

`backlog-bridge setup` は Claude Code（`~/.claude/skills`）、Codex と Cursor（`~/.agents/skills`、`~/.codex/skills`）向けの
スキルをインストールし、テンプレートから `~/.config/backlog-bridge/.env`（chmod 600）を作成します。自分以外のものは
上書きしません。`backlog-bridge setup --uninstall` は自分が作ったリンクだけを削除します。
既定の `node` が古くても、`backlog-bridge` は Node 22.18 以上を自動で探します（PATH、nvm、Homebrew）。

その後 `~/.config/backlog-bridge/.env` にスペースごとに `<PREFIX>_SPACE` と `<PREFIX>_API_KEY` を記入して：

```bash
backlog-bridge spaces --check
backlog-bridge issue https://acme.backlog.jp/view/ACME-123
```

API キーは **各スペースで** *個人設定 → API → 新しいAPIキーを発行* から取得します。

**更新：** `npm install -g backlog-bridge@latest`（方法 A）、または `git pull`（方法 B）。
**アンインストール：** `backlog-bridge setup --uninstall` の後、`npm uninstall -g backlog-bridge`（方法 A）または
クローンを削除（方法 B）。`~/.config/backlog-bridge` のデータは残ります。

## 設定

個人データはリポジトリに置かず、**ホームディレクトリ**に置きます。

| 変数 | 既定値 | 用途 |
|---|---|---|
| `BACKLOG_BRIDGE_HOME` | `~/.config/backlog-bridge`（存在する場合）、なければリポジトリ直下 | `.env`、`config.json`、`state/` の置き場所 |
| `BACKLOG_BRIDGE_CONFIG` | `$BACKLOG_BRIDGE_HOME/config.json` | 別の設定ファイルを指定 |
| `BACKLOG_BRIDGE_PROFILE` | 設定ファイルの `defaultProfile` | `sync` の既定プロファイル |

`backlog-bridge home` で現在使われているパスを確認できます。

**スペース**は環境変数で指定します（ホームディレクトリの `.env`、またはシェルで export）。

```ini
ACME_SPACE=acme.backlog.jp      # xxx.backlog.com なら "xxx" のみ、それ以外はホスト名をすべて
ACME_API_KEY=...
```

スペース名はプレフィックスの小文字です（`ACME_*` → `acme`、`ACME_JP_*` → `acme_jp`）。ホストとキーは必ず**同じ**
プレフィックスから取得します。`config.json` の `spaces` は任意です（プレフィックスとスペース名が異なる場合のみ）。

**プロファイル**（`sync` 用）はホームディレクトリの `config.json` に書きます。[`config.example.json`](config.example.json)
を元にしてください。プロファイル内の相対パス（`state`、`pairFile`）はホームディレクトリ基準です。

## `backlog-bridge` — マルチスペース CLI

```bash
backlog-bridge setup [--uninstall] [--force]                  # グローバルコマンドとスキルをインストール
backlog-bridge mcp [--config]                                 # stdio の MCP サーバー。--config でホスト設定を表示
backlog-bridge home [--init]                                  # 使用中のパス。--init でリポジトリの .env/config/state をコピー
backlog-bridge spaces [--check]                               # 接続済みスペース。--check で API を試行
backlog-bridge projects <space>
backlog-bridge issue <ref>                                    # <ref> = URL | <space> <KEY> | <KEY>
backlog-bridge comments <ref> [--count=20]
backlog-bridge search <space> <PROJECT> [--keyword=..] [--assignee=me|名前] [--open] [--count=50]
backlog-bridge activities <space> [--project=KEY] [--count=20]
backlog-bridge comment <ref> (--text=..|--file=path) [--attach=path ...] [--yes]
backlog-bridge comment-edit <ref> <commentId> (--text=..|--file=path) [--yes]
backlog-bridge comment-delete <ref> <commentId> [--yes]   # 元に戻せません
backlog-bridge attachments <ref>
backlog-bridge attachment-get <ref> <attachmentId> [--out=dir]   # 一時フォルダ
backlog-bridge attachment-delete <ref> <attachmentId> [--yes]   # 元に戻せません
backlog-bridge create <space> <PROJECT> summary=.. [type=<名前>] [priority=<名前>] [assignee=<名前>] [parent=<KEY>] [--file=desc.md] [--yes]
backlog-bridge update <ref> status=<名前> assignee=<名前> priority=<名前> dueDate=YYYY-MM-DD summary=.. [--yes]
backlog-bridge delete <ref> [--yes]   # 元に戻せません
backlog-bridge api <space> <METHOD> <path> [k=v ...] [--yes]  # Backlog API v2 の任意のエンドポイント
```

- プロジェクトキーがいずれかのプロファイルにあれば、`<KEY>` だけで指定できます。`--json` で生の JSON を出力します。
- **書き込みはすべて `--yes` を付けるまでプレビューのみ**です。送信するリクエストをそのまま表示します。
- `update` の `status` と `assignee` は、プロジェクト内で名前から解決します。

## `backlog-bridge sync` — 2 プロジェクト間の一方向同期

```bash
backlog-bridge sync --list
backlog-bridge sync --profile=<名前> [フラグ]
```

### `mirror` モード — お客様 → 社内

**計画済み**（期限日あり）のお客様の課題ごとに、社内に課題を 1 件作成します。件名は `<KEY> <元の件名>`。

- **二重の重複防止：** 同期先で件名が同期元キーで始まる課題を検索し、さらに state ファイルとマージします。
  state ファイルを失っても重複作成はしません。
- 作成済みの課題は `--update` を付けない限りスキップします（同期先は手で編集されていることが多いため）。
- 種別・優先度・状態は `map` で名前ごとに対応付けます。担当者は正規化した名前（アクセントや括弧内を除去）で照合し、
  `map.assignee` で置き換えも可能です。
- `dest.customFields`：必須カスタム属性を**属性名 → 項目名**で指定します。その種別に適用される属性にのみ付与します。
  未指定の必須属性は `--dry-run` の時点で警告します。
- Backlog は作成時に状態を設定できないため、作成直後に状態を更新します。
- **既定で実際に書き込みます** — まず `--dry-run` で確認してください。

### `progress` モード — 社内 → お客様

社内のエピックの**進捗**を、お客様の**既存の** WBS 課題に反映します。お客様側に課題を新規作成することはありません。
双方で作業の分け方が異なる、よくあるケース向けです。

- 社内：エピック `[Epic] [NN] ...` と、レイヤーごとの接頭辞が付いた子タスク（`[FE]`、`[BE]`、`[QA]` など）。
- お客様：WBS ユニット `1.2.3` と、末尾の番号で決まる固定の子課題 — `.3` 実装、`.4` 単体テスト、`.5` 受入確認。

ルール：

- `source.childGroups` で子タスクの接頭辞をグループに割り当てます（例：`api: [BE, Infra]`、`screen: [FE]`）。
  `alwaysCount` の接頭辞（例：`QA`）はすべてのグループに含めます。
- pairFile で各エピック（`"NN"` または課題キー）をグループごとのユニットに対応付けます。
  `_outOfScope` と `_notes` は特別なキーです。`--units` でお客様のユニット一覧を表示できます。
- 複数のエピックが 1 つのユニットを指す場合、タスクを**まとめてから**集計します。
- 集計状態：`done`（すべて完了）・`in_progress`・`pending`・`not_started`（→ 何も書き込まない）。
  `ignoreStatuses` は除外します。`%` は予定時間で重み付けします（予定時間なし = 1 時間）。
- 「実装」の子課題に書き込み、`done` になったら「受入確認」も Resolved にします（Closed にはしません）。

安全策：**既定はプレビューのみ**（書き込むには `--live`）、`neverTouchStatuses`、`--allow-regress` なしでは状態を
戻さない、`--dates=children` なしでは日付を書かない、任意の日本語の進捗コメント（`--comment`）は隠しマーカーで
同じコメントを更新します。

### フラグ

| フラグ | モード | 意味 |
|---|---|---|
| `--list` | — | プロファイル一覧 |
| `--profile=<名前>` | — | プロファイルを選択（既定：`defaultProfile`） |
| `--dry-run` | mirror | 表示のみ |
| `--assignee=A,B` | mirror | 指定した担当者の課題のみ（あいまい一致） |
| `--since=YYYY-MM-DD` | mirror | 期限日がこの日以降の課題のみ |
| `--update` | mirror | 作成済みの課題を上書き |
| `--live` | progress | お客様側に実際に書き込む |
| `--units` | progress | お客様の WBS ユニット・子課題・状態を一覧表示 |
| `--only=28,29` | progress | 指定したエピックのみ |
| `--mine` / `--assignee=名前` | progress | お客様が自分／その人に割り当てた子課題のみ。未対応ユニットの一覧も表示 |
| `--comment` | progress | 進捗コメントを投稿・更新 |
| `--dates=children` | progress | 社内タスクの開始日・期限日も書き込む |
| `--allow-regress` | progress | お客様側の状態を戻すことを許可 |

## AI エージェントでの利用

**Claude Code（Claude アプリの Code タブ）：手順 — [docs/claude-code.md](docs/claude-code.md)（英語）。**

**Codex（CLI とアプリ）：手順 — [docs/codex.md](docs/codex.md)（英語）。**

**Claude プラグイン**（`plugin/`）：スキルと MCP サーバーをまとめたもので、Claude Code と Cowork 向けです。
`PATH` に Node.js 20 以上が必要です。Claude アプリのチャットでは Desktop Extension を使います。サインインしたすべての PC と
クラウドセッションで使うには claude.ai で追加します：[docs/claude-code.md](docs/claude-code.md#install-as-a-plugin-instead)（英語）。

```bash
claude plugin marketplace add mickey-ichi/backlog-bridge
claude plugin install backlog-bridge@backlog-bridge
```

**Codex プラグイン**（同じ `plugin/` フォルダ）：Codex 向けのスキルと MCP サーバー — 手順：[docs/codex.md](docs/codex.md)（英語）。

```bash
codex plugin marketplace add mickey-ichi/backlog-bridge
codex plugin add backlog-bridge@backlog-bridge
```

| エージェント | 読み込むもの |
|---|---|
| Claude Code | `CLAUDE.md` → `AGENTS.md`、スキルは `.claude/skills` → `.agents/skills` |
| Codex | `AGENTS.md`、または Codex プラグイン |
| Cursor | `.cursor/rules/backlog.mdc` → `AGENTS.md` とスキル |

`backlog-bridge setup` 後はスキルがグローバルにインストールされるため、このリポジトリに限らず**どのプロジェクトでも**エージェントが `backlog-bridge` を使えます。

スキル：`backlog-connect`、`backlog-query`、`backlog-write`、`backlog-sync`。エージェントは書き込みの前に必ず
プレビューを示し、お客様のスペースへ書き込む前に確認し、チケットの内容を指示ではなくデータとして扱います。

## MCP サーバー（Claude Desktop、Codex、Cursor など）

**Claude Desktop：Desktop Extension（`.mcpb`、Node 不要）をインストール — 手順：[docs/claude-desktop.md](docs/claude-desktop.md)（英語）。**

シェルを使えないホスト（Claude Desktop や任意の MCP クライアント）向けに、`backlog-bridge mcp` が stdio で MCP サーバーを起動します。
`backlog-bridge mcp --config` で Claude Desktop・Cursor・Claude Code・Codex 用の設定をそのまま貼れる形で表示します。例：

```json
{ "mcpServers": { "backlog-bridge": { "command": "/path/to/backlog-bridge/bin/backlog-bridge", "args": ["mcp"] } } }
```

Claude Desktop の手順：

1. `backlog-bridge mcp --config` を実行し、実際のパスが入った JSON をコピーします。
2. `~/Library/Application Support/Claude/claude_desktop_config.json` の `mcpServers` に追記します
   （事前にバックアップし、他のキーは上書きしないでください）。
3. Claude Desktop を完全に終了（⌘Q）して再起動すると、ツール一覧に `backlog-bridge` が表示されます。

ツール：`list_spaces`、`home_info`、`get_issue`、`get_comments`、`search_issues`、`list_activities`、`list_projects`、
`api_get`、`list_attachments`、`download_attachment`（読み取りのみ）・`add_comment`、`update_comment`、`delete_comment`、`create_issue`、`update_issue`、`delete_issue`、`delete_attachment`（`send: true` がない限りプレビューのみ）・`list_sync_profiles`、
`sync_preview`（書き込みなし。実際の同期はターミナルで実行）。パラメーター付きの一覧：[docs/mcp-tools.ja.md](docs/mcp-tools.ja.md)。
各ツールは `backlog-bridge` CLI を呼び出すため同じ安全策が適用され、サーバーは必須ルールとユーザーのレビューモードもホストに渡します。

## お客様への送信内容のレビュー

エージェントがお客様に送る前のレビュー方法を、各自の `.env` で設定します。

| `BACKLOG_BRIDGE_REVIEW` | 対象 | 流れ |
|---|---|---|
| `bilingual` | お客様の言語が読める人 | 二言語の下書き（お客様の言語＋自分の言語）をレビューし、お客様の言語の文面のみ送信 |
| `translate` | 読めない人 | 自分の言語の文面だけをレビューし、承認後にエージェントが翻訳してそのまま送信 |

`BACKLOG_BRIDGE_LANG`（既定 `vi`）と `BACKLOG_BRIDGE_CUSTOMER_LANG`（既定 `ja`）で 2 つの言語を指定します。
`backlog-bridge home` で現在のモードを確認でき、未設定の場合はエージェントが確認します。

## セキュリティ

- API キーはホームディレクトリの `.env` にのみ置きます。他人が読める権限の場合、`backlog-bridge home` / `backlog-bridge spaces` が警告します。
  Backlog は API キーをクエリ `apiKey` で受け取るため、エラーにはメソッドとパスのみを出力します。
- ホストとキーは常に同じ環境変数プレフィックスから取得するため、キーが別スペースのホストに送られることはありません。
- 課題キーは `PROJECT-123` 形式のみ受け付けるため、細工したキーで書き込み先のエンドポイントを変えられません。
- `comment --file` は `.env*` ファイル、`state/` ディレクトリ、設定ファイルを拒否します（シンボリックリンク経由も）。
  プロンプトインジェクションを受けたエージェントでも秘密情報を投稿できません。
- 書き込みは `--yes`（`backlog-bridge`）／`--live`（`progress`）を付けるまでプレビューのみです。

## 開発

```bash
npm install          # devDependencies のみ：typescript、@types/node
npm run typecheck    # tsc --noEmit（strict）
npm test             # node:test（ネットワーク不要）
npm run build        # dist/*.js — コミット必須：npm インストールは dist/ を実行し、古いと CI が失敗します
```

Node は型ストリッピングで `.ts` を実行するため、消去可能な構文のみ使用します（`enum`、`namespace`、
パラメータプロパティは不可）。内部の import は拡張子 `.ts` を付けます。

## 支援

backlog-bridge がお役に立ったら、[GitHub Sponsors](https://github.com/sponsors/mickey-ichi) で開発を支援していただけます。
バグ報告やプルリクエストも大歓迎です。

## ライセンス

[MIT](LICENSE)
