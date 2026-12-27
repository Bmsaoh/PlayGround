#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="$PROJECT_DIR/app"
PORT="${PORT:-3000}"
: "${OPENCODE_WEB_DIR:?OPENCODE_WEB_DIR must point to worker metadata storage}"
mkdir -p "$OPENCODE_WEB_DIR"

cd "$APP_DIR"
/usr/bin/time -p npm ci --no-audit --no-fund
/usr/bin/time -p npm run build
/usr/bin/time -p node - "$PROJECT_DIR" "$APP_DIR/dist" "$OPENCODE_WEB_DIR/deployment-output.json" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const [project, directory, output] = process.argv.slice(2);
const root = path.resolve(project);
const built = path.resolve(directory);
if (!built.startsWith(root + path.sep) || !fs.existsSync(path.join(built, 'index.html'))) {
  throw new Error('Build output must be an index.html directory inside PROJECT_DIR.');
}
fs.writeFileSync(output, JSON.stringify({ project: root, directory: built }));
NODE
/usr/bin/time -p ./node_modules/.bin/vite preview --host 0.0.0.0 --port "$PORT" --strictPort
