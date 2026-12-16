#!/usr/bin/env bash
# 一键门禁：顺序与 CI 一致，任何一步失败立即退出（脚本退出码即结论）。
# 日志写到 .ci-logs/，便于失败后回看；该目录不进版本库。
set -euo pipefail

cd "$(dirname "$0")/.."

LOG_DIR=".ci-logs"
mkdir -p "$LOG_DIR"
LOG_FILE="$LOG_DIR/$(date +%Y%m%d-%H%M%S).log"

run() {
  local name="$1"
  shift
  printf '\n== %s ==\n' "$name" | tee -a "$LOG_FILE"
  if "$@" >>"$LOG_FILE" 2>&1; then
    printf '[PASS] %s\n' "$name" | tee -a "$LOG_FILE"
  else
    printf '[FAIL] %s（详见 %s）\n' "$name" "$LOG_FILE" | tee -a "$LOG_FILE"
    exit 1
  fi
}

run "lint" npm run lint
run "format" npm run format:check
run "typecheck" npm run typecheck
run "build" npm run build
run "unit" npm test
run "e2e" npm --prefix backend run test:e2e

printf '\n全部通过。日志：%s\n' "$LOG_FILE"
