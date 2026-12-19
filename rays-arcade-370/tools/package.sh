#!/bin/sh
# tools/package.sh [outdir]: builds the Glasshouse ZIP (app files at the archive root, like the supplied
# RaysArcade370.zip) and the webOS IPK from this folder, leaving out tools/, docs/ and notes.
# The IPK needs ares-package (npm install @webos-tools/cli); set ARES to its path if it is not on PATH.
set -e
cd "$(dirname "$0")/.."
ver=$(node -p "require('./appinfo.json').version")
out=$(mkdir -p "${1:-dist}" && cd "${1:-dist}" && pwd)
stage=$(mktemp -d)
for f in *; do
  case "$f" in tools|docs|dist|*.md) continue ;; esac
  cp -a "$f" "$stage/"
done
rm -f "$out/RaysArcade-$ver.zip"
(cd "$stage" && zip -qrX "$out/RaysArcade-$ver.zip" .)
"${ARES:-ares-package}" "$stage" -o "$out" >/dev/null
rm -rf "$stage"
ls -l "$out"
