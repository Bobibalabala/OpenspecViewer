#!/bin/bash
set -e
cd "$(dirname "$0")/.."

echo "==> Building frontend..."
npm run build

echo "==> Copying dist into server package..."
rm -rf server/dist
cp -r dist server/dist

echo "==> Installing with pip..."
pip install .

echo ""
echo "Done! Run: openspec-viewer"
