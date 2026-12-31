#!/bin/sh
set -eu
cd "$(dirname "$0")/../Fern2"
for file in *.js ../scripts/*.cjs ../tests/*.cjs; do node --check "$file"; done
node ../tests/lists.cjs
node ../tests/extension.cjs
node ../tests/picker.cjs
