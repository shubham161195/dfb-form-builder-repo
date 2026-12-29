#!/bin/sh
# Docker bootstrap: create ONLY .env.development from .env.example when needed.
# Never creates .env.local, .env.testing, .env.staging, .env.uat, .env.production, or .env.
# Never overwrites an existing .env.development.
set -e

if [ ! -f .env.example ]; then
  echo ">> WARNING: .env.example not found — skipping env bootstrap"
  exit 0
fi

# Prefer an existing .env.local — do not create .env.development in that case
if [ -f .env.local ]; then
  echo ">> .env.local already exists — skipping .env.development creation"
  exit 0
fi

if [ -f .env.development ]; then
  echo ">> .env.development already exists — keeping it (not copying .env.example)"
  exit 0
fi

cp .env.example .env.development
echo ">> Created .env.development from .env.example"
