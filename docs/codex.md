# backlog-bridge with Codex

[Tiếng Việt](codex.vi.md)

## Install the plugin (recommended)

```bash
codex plugin marketplace add mickey-ichi/backlog-bridge
codex plugin add backlog-bridge@backlog-bridge
```

The plugin bundles the MCP server (no `npx`, no global install) and the four skills: `backlog-connect`,
`backlog-query`, `backlog-write`, `backlog-sync`. After adding the marketplace you can also install it from the plugin
list in the Codex app. It needs Node.js 20+ on `PATH`.

Update later:

```bash
codex plugin marketplace upgrade backlog-bridge
codex plugin add backlog-bridge@backlog-bridge
```

Start a new Codex session after installing or updating. `codex mcp list` should show `backlog-bridge`.

## Connect your spaces

Ask Codex "connect backlog-bridge" (or call the `create_data_folder` tool). It creates `~/.config/backlog-bridge/.env`
from the template. Open that file yourself and fill in one `<PREFIX>_SPACE` / `<PREFIX>_API_KEY` pair per space; never
paste API keys into the chat. Then ask "list my Backlog spaces" (`list_spaces`).

Codex passes only a few environment variables (such as `HOME` and `PATH`) to MCP servers. The plugin also lets these
through from the environment Codex starts in: `BACKLOG_BRIDGE_HOME`, `BACKLOG_BRIDGE_CONFIG`, `BACKLOG_BRIDGE_REVIEW`,
`BACKLOG_BRIDGE_LANG`, `BACKLOG_BRIDGE_CUSTOMER_LANG`. API keys belong in the `.env` file, not in your shell.

## Try it

- "Show PROJ-123 with its comments."
- "What changed in the customer space since yesterday?"
- "Draft a reply to PROJ-123 saying the fix is deployed to staging." The skill shows the draft and follows your
  review mode (`BACKLOG_BRIDGE_REVIEW`) before anything is sent to a customer's space.

Every write is a dry run first; Codex sends it (`send: true`) only after you approve the exact content. Real syncs
between projects stay in the terminal: `backlog-bridge sync` (`npm install -g backlog-bridge`).

## Without the plugin

Register the server yourself and install the skills globally:

```bash
npm install -g backlog-bridge
backlog-bridge setup          # skills into ~/.agents/skills (Codex, Cursor), ~/.claude/skills, ~/.codex/skills
codex mcp add backlog-bridge -- backlog-bridge mcp
```

`backlog-bridge mcp --config` prints the same for every client. Don't keep both the plugin and a
`[mcp_servers.backlog-bridge]` entry: Codex would start two servers with the same tools.

## Troubleshooting

| Symptom | Fix |
|---|---|
| No backlog-bridge tools in Codex | Start a new session; check `codex plugin list` says `installed, enabled` |
| `list_spaces` says there are no spaces | Fill in `~/.config/backlog-bridge/.env` (or the folder in `BACKLOG_BRIDGE_HOME`) |
| A setting from your shell is ignored | Only the variables listed above are passed; put the rest in `.env` |
| Tool call times out | The plugin sets `tool_timeout_sec = 120`; very large searches can still take longer, narrow them |

## Upload ZIP in ChatGPT

Download **`backlog-bridge-<version>-plugin.zip`** from [GitHub Releases](https://github.com/mickey-ichi/backlog-bridge/releases) Assets and select it in New Plugin. Do not upload the Source code archives: those include a `.claude/skills` symlink rejected by the uploader.

The ZIP contains root Agent Plugins 1.0 manifests, four skills and the bundled MCP server. MCP uses local stdio and needs a desktop host supporting local MCP plus Node.js 20+. Uploading does not host a server for ChatGPT web/mobile. After installation, check all four skills and the MCP connection, then call `list_spaces` to verify the runtime.

Build from source with `npm ci && npm run pack:plugin` (Python 3.9+ required); the ZIP is written to `build/`.
