import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const python = process.platform === 'win32' ? 'python' : 'python3';

test('upload ZIP contains portable metadata, four skills and bundled MCP without symlinks', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'backlog-plugin-'));
  try {
    const out = path.join(temp, 'plugin.zip');
    execFileSync(python, [path.join(root, 'scripts/pack-plugin.py'), '--out', out]);
    const result = JSON.parse(execFileSync(python, ['-c', `
import json, sys, zipfile, stat
with zipfile.ZipFile(sys.argv[1]) as z:
 assert z.testzip() is None
 assert all(stat.S_ISREG(i.external_attr >> 16) for i in z.infolist())
 print(json.dumps({'names': z.namelist(), 'manifest': json.loads(z.read('plugin.json')), 'mcp': json.loads(z.read('mcp.json'))}))
`, out], { encoding: 'utf8' }));
    assert.equal(result.manifest.$schema, 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
    assert.equal(result.manifest.name, 'backlog-bridge');
    assert.equal(result.manifest.version, JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version);
    assert.equal(result.mcp.$schema, 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json');
    assert.equal(result.mcp.mcpServers['backlog-bridge'].type, 'stdio');
    assert.deepEqual(result.mcp.mcpServers['backlog-bridge'].args, ['${PLUGIN_ROOT}/server/dist/cli.js', 'mcp']);
    assert.ok(result.names.includes('server/dist/cli.js'));
    assert.equal(result.names.filter((n: string) => /^skills\/[^/]+\/SKILL.md$/.test(n)).length, 4);
    assert.ok(!result.names.some((n: string) => /(^|\/)(\.env|node_modules|marketplace.json|\.git)(\/|$)/.test(n)));
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
