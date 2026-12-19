#!/usr/bin/env bash
# Packages the reusable source project (no node_modules / renders).
set -euo pipefail
cd "$(dirname "$0")/.."
rm -f dist/Last_Marble_Standing_Source.zip
zip -qr dist/Last_Marble_Standing_Source.zip \
  README.md package.json package-lock.json tsconfig.json .gitignore config src scripts game assets \
  -x "*.DS_Store"
ls -la dist/Last_Marble_Standing_Source.zip
