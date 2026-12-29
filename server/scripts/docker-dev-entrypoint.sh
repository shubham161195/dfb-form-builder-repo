#!/bin/sh
set -e

# ---------------------------------------------------------------------------
# Ensure env bootstrap — only creates .env.development when .env.local is missing.
# Never creates .env.local / .env.testing / .env.staging / .env.uat / .env.production / .env.
# ---------------------------------------------------------------------------
if [ -f ./scripts/ensure-env.sh ]; then
  # Normalize CRLF if the script was edited on Windows
  sed -i 's/\r$//' ./scripts/ensure-env.sh 2>/dev/null || true
  chmod +x ./scripts/ensure-env.sh
  /bin/sh ./scripts/ensure-env.sh
elif [ -f .env.example ]; then
  # Fallback if ensure-env.sh is not present in the image
  if [ -f .env.local ]; then
    echo ">> .env.local already exists — skipping .env.development creation"
  elif [ -f .env.development ]; then
    echo ">> .env.development already exists — keeping it"
  else
    cp .env.example .env.development
    echo ">> Created .env.development from .env.example"
  fi
fi

MARKER="node_modules/.docker-deps-synced"

# The anonymous /app/node_modules volume can outlive image rebuilds and hide
# packages installed during docker build. Re-sync when the volume is empty or stale.
if [ ! -f "$MARKER" ] || ! cmp -s package-lock.json "$MARKER" 2>/dev/null; then
  echo ">> Syncing npm dependencies (empty or stale node_modules volume)..."
  npm ci --ignore-scripts
  cp package-lock.json "$MARKER"
fi

exec "$@"
