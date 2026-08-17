#!/usr/bin/env bash
# Elastic Beanstalk upload zip — ONLY the files the Node app needs to run.
# Assignment PDFs, docs, Lambda/SAM, and local helpers stay out of this zip.
# The GitHub repo still keeps those files.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${1:-$ROOT/flood-guardians-eb.zip}"
cd "$ROOT"
rm -f "$OUT"

zip -r "$OUT" \
  Procfile \
  package.json \
  package-lock.json \
  server.js \
  src \
  public \
  sql \
  .ebextensions \
  .ebignore \
  .env.example \
  README.md

echo "Created $OUT"
echo "This zip is for Elastic Beanstalk only. Upload it under Upload and deploy."
echo "It does NOT contain assignment PDFs, docs/, lambda/, or .env."
