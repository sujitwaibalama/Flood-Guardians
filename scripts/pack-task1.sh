#!/usr/bin/env bash
# Moodle Task #1 zip (no node_modules, no .env, no local secrets).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NAME="${1:-G1_Task_1_System_Submission.zip}"
OUT="$ROOT/$NAME"
cd "$ROOT"
rm -f "$OUT"
zip -r "$OUT" . \
  -x "node_modules/*" \
  -x ".git/*" \
  -x ".env" \
  -x "*.zip" \
  -x "*.log" \
  -x ".DS_Store" \
  -x ".idea/*" \
  -x ".vscode/*" \
  -x ".elasticbeanstalk/*"
echo "Created $OUT"
echo "Upload this file to Moodle as: G1_Task_1_System Submission.zip"
