#!/usr/bin/env node
// Builds plugin/ — the Claude plugin (directory listing, Claude Code, Cowork): the 4 skills + the MCP server.
// plugin/ is committed (the directory installs straight from GitHub) and must only hold real files: no symlinks,
// no top-level bin/, readable source. CI rebuilds it and fails if the committed copy is stale.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(import.meta.dirname, "..");
const OUT = path.join(ROOT, "plugin");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, ".claude-plugin"), { recursive: true });

const write = (rel, text) => {
  fs.mkdirSync(path.dirname(path.join(OUT, rel)), { recursive: true });
  fs.writeFileSync(path.join(OUT, rel), text);
};
const json = (v) => JSON.stringify(v, null, 2) + "\n";

write(".claude-plugin/plugin.json", json({
  name: "backlog-bridge",
  displayName: "Backlog Bridge",
  version: pkg.version,
  description:
    "Read and write many Backlog (Nulab) spaces at once — issues, comments, search, activity, sync previews. " +
    "Writes are previewed and confirmed; customer replies follow your review mode.",
  author: { name: "mickey-ichi", url: "https://github.com/mickey-ichi" },
  homepage: "https://github.com/mickey-ichi/backlog-bridge",
  repository: "https://github.com/mickey-ichi/backlog-bridge",
  license: pkg.license,
  keywords: ["backlog", "nulab", "project-management", "multi-space"],
  privacyPolicyUrl: "https://github.com/mickey-ichi/backlog-bridge/blob/main/plugin/README.md#privacy",
  supportUrl: "https://github.com/mickey-ichi/backlog-bridge/issues",
  documentationUrl: "https://github.com/mickey-ichi/backlog-bridge/blob/main/docs/claude-code.md",
}));

// Agent Plugins 1.0: portable upload format, alongside the existing host overlays.
write("plugin.json", json({
  $schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  name: pkg.name,
  version: pkg.version,
  description: "Read and write many Backlog spaces, with previewed writes and customer reply review.",
  author: { name: "mickey-ichi", url: "https://github.com/mickey-ichi" },
  homepage: pkg.homepage,
  repository: "https://github.com/mickey-ichi/backlog-bridge",
  license: pkg.license,
  extensions: {
    "com.openai": {
      interface: {
        displayName: "Backlog Bridge",
        shortDescription: "Connect many Backlog spaces",
        developerName: "mickey-ichi",
        capabilities: [],
      },
    },
  },
}));
write("mcp.json", json({
  $schema: "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json",
  mcpServers: {
    "backlog-bridge": {
      type: "stdio",
      command: "node",
      args: ["${PLUGIN_ROOT}/server/dist/cli.js", "mcp"],
      cwd: "${PLUGIN_ROOT}",
    },
  },
}));

// Local stdio server: started as a plain file under ${CLAUDE_PLUGIN_ROOT} — no shell, no npx, no npm script.
write(".mcp.json", json({
  mcpServers: {
    "backlog-bridge": { command: "node", args: ["${CLAUDE_PLUGIN_ROOT}/server/dist/cli.js", "mcp"] },
  },
}));

// Codex reads .codex-plugin/plugin.json before .claude-plugin/. It doesn't expand ${CLAUDE_PLUGIN_ROOT}, and a relative
// cwd is resolved against the plugin root, so cwd "." + a relative path finds the bundled server (checked with
// codex-cli 0.171: without cwd the server doesn't start). Codex passes only a few variables (HOME, PATH...) to MCP
// servers; env_vars lets the settings people keep in their shell through. API keys stay in the .env file.
write(".codex-plugin/plugin.json", json({
  name: "backlog-bridge",
  version: pkg.version,
  description:
    "Read and write many Backlog (Nulab) spaces at once — issues, comments, search, activity, sync previews. " +
    "Writes are previewed and confirmed; customer replies follow your review mode.",
  author: { name: "mickey-ichi", url: "https://github.com/mickey-ichi" },
  homepage: "https://github.com/mickey-ichi/backlog-bridge",
  repository: "https://github.com/mickey-ichi/backlog-bridge",
  license: pkg.license,
  keywords: ["backlog", "nulab", "project-management", "multi-space"],
  skills: "./skills",
  mcpServers: "./.codex-mcp.json",
}));
write(".codex-mcp.json", json({
  mcpServers: {
    "backlog-bridge": {
      type: "stdio",
      command: "node",
      args: ["server/dist/cli.js", "mcp"],
      cwd: ".",
      tool_timeout_sec: 120,
      env_vars: ["BACKLOG_BRIDGE_HOME", "BACKLOG_BRIDGE_CONFIG", "BACKLOG_BRIDGE_REVIEW", "BACKLOG_BRIDGE_LANG", "BACKLOG_BRIDGE_CUSTOMER_LANG"],
    },
  },
}));
// Marketplace for `codex plugin marketplace add mickey-ichi/backlog-bridge`.
fs.mkdirSync(path.join(ROOT, ".agents", "plugins"), { recursive: true });
fs.writeFileSync(path.join(ROOT, ".agents", "plugins", "marketplace.json"), json({
  name: "backlog-bridge",
  plugins: [{
    name: "backlog-bridge",
    source: { source: "local", path: "./plugin" },
    policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" },
    category: "Productivity",
  }],
}));

// Marketplace for `claude plugin marketplace add mickey-ichi/backlog-bridge` and claude.ai. No version here: Claude Code
// reads it from plugin/.claude-plugin/plugin.json, and users only get an update when that version changes.
fs.mkdirSync(path.join(ROOT, ".claude-plugin"), { recursive: true });
fs.writeFileSync(path.join(ROOT, ".claude-plugin", "marketplace.json"), json({
  name: "backlog-bridge",
  description: "Backlog Bridge: MCP server and skills for many Backlog (Nulab) spaces at once.",
  owner: { name: "mickey-ichi", url: "https://github.com/mickey-ichi" },
  plugins: [{
    name: "backlog-bridge",
    source: "./plugin",
    description:
      "Read and write many Backlog (Nulab) spaces at once — issues, comments, search, activity, sync previews. " +
      "Writes are previewed and confirmed; customer replies follow your review mode.",
    category: "productivity",
  }],
}));

// Server: the committed dist/ build. dist/ reads its version from package.json and the .env template from
// env.example (same layout as the .mcpb bundle).
fs.cpSync(path.join(ROOT, "dist"), path.join(OUT, "server", "dist"), { recursive: true });
fs.copyFileSync(path.join(ROOT, ".env.example"), path.join(OUT, "server", "env.example"));
fs.copyFileSync(path.join(ROOT, "config.example.json"), path.join(OUT, "server", "config.example.json"));
write("server/package.json", json({ name: pkg.name, version: pkg.version, type: "module", license: pkg.license }));
fs.copyFileSync(path.join(ROOT, "LICENSE"), path.join(OUT, "LICENSE"));
// Listing icon: the directory reads .claude-plugin/icon.png (square PNG, 512–2048 px).
fs.copyFileSync(path.join(ROOT, "assets", "icon.png"), path.join(OUT, ".claude-plugin", "icon.png"));

// Skills: copies (symlinks aren't allowed), with a note mapping CLI commands to this plugin's MCP tools.
const NOTE = `
> **Plugin (Claude, Codex):** when the \`backlog-bridge\` command isn't installed, use this plugin's MCP tools instead —
> \`list_spaces\`, \`home_info\`, \`create_data_folder\`, \`get_issue\`, \`get_comments\`, \`search_issues\`,
> \`list_activities\`, \`list_projects\`, \`api_get\`, \`list_attachments\`, \`download_attachment\`, \`add_comment\`, \`update_comment\`, \`delete_comment\`, \`create_issue\`, \`update_issue\`, \`delete_issue\`, \`delete_attachment\`, \`list_sync_profiles\`,
> \`sync_preview\`. The same rules apply: writes return a preview first and are sent (\`send: true\`) only after the
> user approves. Real sync runs need the CLI: \`npm install -g backlog-bridge\`.
`;
const skillsDir = path.join(ROOT, ".agents", "skills");
for (const name of fs.readdirSync(skillsDir).sort()) {
  const src = fs.readFileSync(path.join(skillsDir, name, "SKILL.md"), "utf8");
  const end = src.indexOf("\n---\n", 4) + 5; // after the closing frontmatter fence
  write(`skills/${name}/SKILL.md`, src.slice(0, end) + NOTE + src.slice(end));
}

write("README.md", `# Backlog Bridge — agent plugin

Connects your agent to **many Backlog (Nulab) spaces at once** — your internal space and your customers' — so you can
paste any Backlog link and read, search or update it from the same conversation. backlog-bridge picks the right space
and API key from the link. Every write is a preview until you approve it, and replies to a customer follow your review
mode (\`bilingual\` or \`translate\`).

Source, CLI and full documentation: https://github.com/mickey-ichi/backlog-bridge

## What's inside

- **Skills** \`backlog-connect\`, \`backlog-query\`, \`backlog-write\`, \`backlog-sync\`: how to connect spaces, read
  issues, write safely (preview → approval → send) and preview syncs.
- **MCP server** (local, stdio): tools \`list_spaces\`, \`home_info\`, \`create_data_folder\`, \`get_issue\`,
  \`get_comments\`, \`search_issues\`, \`list_activities\`, \`list_projects\`, \`api_get\`, \`list_attachments\`, \`download_attachment\`, \`add_comment\`, \`update_comment\`, \`delete_comment\`,
  \`create_issue\`, \`update_issue\`, \`delete_issue\`, \`delete_attachment\`, \`list_sync_profiles\`, \`sync_preview\`.
  Parameters and details: [docs/mcp-tools.md](https://github.com/mickey-ichi/backlog-bridge/blob/main/docs/mcp-tools.md).

The MCP server runs on your computer, so it works in **Claude Code** and in **Cowork sessions on your computer**.
Chat in the Claude app ignores local servers — use the Desktop Extension (\`.mcpb\`) from the GitHub Releases there.

## ChatGPT / Codex upload

Use the release asset named \`backlog-bridge-<version>-plugin.zip\`, not the GitHub source archive.
It includes Agent Plugins 1.0 manifests at the archive root, four skills and the local MCP server.
The server needs a desktop host that supports local stdio MCP and Node.js 20+; uploading does not host a
remote server for web/mobile. After installing, check the four skills and call \`list_spaces\`.

## Setup

1. **Node.js 20 or newer** on your \`PATH\` (\`node -v\`).
2. Ask Claude to *"set up backlog-bridge"* — the \`create_data_folder\` tool creates \`~/.config/backlog-bridge/.env\`
   (readable only by you) from a template.
3. Open that file yourself and add one pair of lines per space (API key from *Personal Settings → API* on each space):

   \`\`\`ini
   ACME_SPACE=acme.backlog.jp
   ACME_API_KEY=<your key>
   \`\`\`

   Never paste a key into the chat. Optionally set \`BACKLOG_BRIDGE_REVIEW=bilingual\` or \`=translate\`.
4. Ask *"list my Backlog spaces and check the keys"*.

## What it runs, reads and sends

- **Runs:** \`node server/dist/cli.js mcp\` (the MCP server); each tool runs the same CLI as a child process. No
  shell, no package downloads, no install scripts.
- **Reads:** \`~/.config/backlog-bridge/.env\` (your API keys), \`config.json\` and \`state/\` in that folder
  (\`$BACKLOG_BRIDGE_HOME\` if you set it).
- **Sends:** HTTPS requests to the Backlog API (\`https://<space>/api/v2/...\`) of the spaces listed in your \`.env\`
  only, each with that space's own API key. Nothing else — no telemetry, no third-party services.
- **Writes:** to Backlog only through the write tools (\`add_comment\`, \`update_comment\`, \`delete_comment\`, \`create_issue\`, \`update_issue\`, \`delete_issue\`, \`delete_attachment\`), and only when called with \`send: true\` after a
  preview. Locally, \`create_data_folder\` creates the data folder and \`.env\` template and never overwrites a file.

## Privacy

backlog-bridge has no server of its own and collects nothing. Your API keys stay in a local file and are sent only to
the Backlog space they belong to. Issue and comment content goes from Backlog to Claude only when you ask for it; it
is then handled under your Claude plan's terms. Backlog's own privacy policy applies to the data on Backlog.

## License

MIT — see \`LICENSE\`.
`);

console.log(`plugin/ built (v${pkg.version})`);

// Official MCP Registry entry (published by the Release workflow with mcp-publisher). The registry checks that the npm
// package of this version carries the same `mcpName`.
fs.writeFileSync(path.join(ROOT, "server.json"), json({
  $schema: "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
  name: pkg.mcpName,
  title: "Backlog Bridge",
  description: "Read and write many Backlog (Nulab) spaces at once: issues, comments, search, sync previews.",
  repository: { url: "https://github.com/mickey-ichi/backlog-bridge", source: "github" },
  websiteUrl: "https://github.com/mickey-ichi/backlog-bridge#readme",
  version: pkg.version,
  packages: [{
    registryType: "npm",
    identifier: pkg.name,
    version: pkg.version,
    transport: { type: "stdio" },
    packageArguments: [{ type: "positional", value: "mcp" }],
    environmentVariables: [{
      name: "BACKLOG_BRIDGE_HOME",
      description: "Folder with .env (one <PREFIX>_SPACE / <PREFIX>_API_KEY pair per space). Default: ~/.config/backlog-bridge",
      isRequired: false,
      format: "filepath",
    }],
  }],
}));
