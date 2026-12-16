#!/usr/bin/env bash
# 把 scripts/hooks/ 下的钩子装进 .git/hooks（.git 不进版本库，所以需要这一步）。
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

for hook in pre-commit pre-push; do
  cp "scripts/hooks/$hook" ".git/hooks/$hook"
  chmod +x ".git/hooks/$hook"
  echo "已安装 .git/hooks/$hook"
done
