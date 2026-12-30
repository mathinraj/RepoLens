#!/usr/bin/env bash
# Package RepoLens-extension/ into one zip per store:
#   dist/repolens-<version>-chrome.zip   (Chrome Web Store)
#   dist/repolens-<version>-edge.zip     (Microsoft Edge Add-ons)
#   dist/repolens-<version>-firefox.zip  (Firefox Add-ons)
# One source for all three. Firefox gets manifest.firefox.json as its manifest;
# each build's STORE constant is set here, and the code branches on it.
# An unpacked Firefox copy is left in dist/firefox/ for about:debugging.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/RepoLens-extension"
OUT="$ROOT/dist"
STORES=(chrome edge firefox)

VERSION="$(node -p "require('$SRC/manifest.json').version")"
FIREFOX_VERSION="$(node -p "require('$SRC/manifest.firefox.json').version")"
if [[ "$VERSION" != "$FIREFOX_VERSION" ]]; then
  echo "error: version mismatch: manifest.json is $VERSION, manifest.firefox.json is $FIREFOX_VERSION" >&2
  exit 1
fi

echo "Running tests…"
for t in "$SRC"/shared/*.test.js; do
  node "$t" > /dev/null
done

# Ollama's default address (port 11434) is the one allowed local URL.
if grep -rIn --exclude='*.min.js' --exclude='*.test.js' -E 'localhost|127\.0\.0\.1' "$SRC" | grep -v '11434' > /dev/null; then
  echo "error: localhost reference found in extension source" >&2
  grep -rIn --exclude='*.min.js' --exclude='*.test.js' -E 'localhost|127\.0\.0\.1' "$SRC" | grep -v '11434' >&2
  exit 1
fi

if ! grep -q "^  STORE: 'chrome',$" "$SRC/shared/constants.js"; then
  echo "error: expected \"  STORE: 'chrome',\" in shared/constants.js" >&2
  exit 1
fi

mkdir -p "$OUT"
rm -f "$OUT"/repolens-*.zip
rm -rf "$OUT/firefox"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

for store in "${STORES[@]}"; do
  dir="$STAGE/$store"
  zip="$OUT/repolens-$VERSION-$store.zip"
  mkdir -p "$dir"
  (cd "$SRC" && tar cf - --exclude='*.test.js' --exclude='.DS_Store' --exclude='*.map' --exclude='manifest.firefox.json' .) | (cd "$dir" && tar xf -)
  if [[ "$store" == "firefox" ]]; then
    cp "$SRC/manifest.firefox.json" "$dir/manifest.json"
  fi
  sed -i.bak "s/^  STORE: 'chrome',$/  STORE: '$store',/" "$dir/shared/constants.js" && rm "$dir/shared/constants.js.bak"
  (cd "$dir" && zip -qr -X "$zip" .)
  echo "Built $zip ($(du -h "$zip" | cut -f1))"
done

cp -R "$STAGE/firefox" "$OUT/firefox"
echo "Unpacked Firefox build: $OUT/firefox (about:debugging → Load Temporary Add-on → manifest.json)"
