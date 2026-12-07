#!/usr/bin/env python3
"""Package only plugin/, including dotfiles, as regular files at the ZIP root."""
import argparse
import json
from pathlib import Path
import stat
import zipfile

ROOT = Path(__file__).resolve().parent.parent
source = ROOT / 'plugin'
version = json.loads((ROOT / 'package.json').read_text())['version']
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--out', type=Path, default=ROOT / 'build' / f'backlog-bridge-{version}-plugin.zip')
out = parser.parse_args().out.resolve()
if out.is_relative_to(source.resolve()):
    raise SystemExit('Archive must be outside plugin/')
files = sorted(source.rglob('*'))
for file in files:
    if file.is_symlink() or not (file.is_file() or file.is_dir()):
        raise SystemExit(f'Unsupported archive member: {file.relative_to(source)}')
for required in ('plugin.json', 'mcp.json', 'server/dist/cli.js'):
    if not (source / required).is_file():
        raise SystemExit(f'Missing {required}; run npm run build first')
manifest = json.loads((source / 'plugin.json').read_text())
if manifest['version'] != version:
    raise SystemExit('Plugin version is stale; run npm run build first')
out.parent.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as archive:
    for file in files:
        if file.is_file():
            info = zipfile.ZipInfo(file.relative_to(source).as_posix())
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(info, file.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
print(out)
