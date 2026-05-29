#!/bin/bash
set -e
cd "$(dirname "$0")/.."

echo "==> Building frontend..."
npm run build

echo "==> Building single binary with PyInstaller..."
pyinstaller \
  --onefile \
  --name openspec-viewer \
  --add-data "dist:dist" \
  --hidden-import uvicorn \
  --hidden-import fastapi \
  --hidden-import httpx \
  --hidden-import watchdog \
  --hidden-import yaml \
  server/main.py

echo ""
echo "Done! Binary at: dist/openspec-viewer"
echo "Run: ./dist/openspec-viewer"
