#!/usr/bin/env bash
# Packages the reusable source project (no node_modules / renders).
set -euo pipefail
cd "$(dirname "$0")/.."
rm -f dist/Escape_The_Glass_Maze_Source.zip
zip -qr dist/Escape_The_Glass_Maze_Source.zip \
  README.md package.json package-lock.json tsconfig.json .gitignore config src scripts game assets \
  -x "*.DS_Store"
ls -la dist/Escape_The_Glass_Maze_Source.zip
