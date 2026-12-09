#!/usr/bin/env bash
# Builds a throwaway repository with git-mq activity in every state:
# landed batches, a bisected gate failure, a rebase conflict,
# queued items, and stacked worktrees.
#
#   scripts/demo-repo.sh /tmp/git-mq-demo
#
# DEMO_GATE_SECS sets how long each gate takes (default 1).
set -euo pipefail

dir="${1:?usage: scripts/demo-repo.sh <directory>}"
rm -rf "$dir"
mkdir -p "$dir"
dir="$(cd "$dir" && pwd)"
cd "$dir"

git init -q --bare origin.git
git init -q -b main app
cd app
git config user.name "Demo Agent"
git config user.email "demo@example.com"
git config commit.gpgsign false
mkdir -p .git/no-hooks
git config core.hooksPath .git/no-hooks
git remote add origin "$dir/origin.git"

mkdir -p src
printf 'export const version = 1;\n' > src/version.js
printf 'export function add(a, b) {\n  return a + b;\n}\n' > src/math.js
gate_secs="${DEMO_GATE_SECS:-1}"
cat > check.sh <<SH
#!/bin/sh
# The demo gate: any file with BROKEN in it fails.
sleep $gate_secs
if grep -rl BROKEN src; then
  echo "FAIL: found BROKEN marker" >&2
  exit 3
fi
echo "all checks passed"
SH
chmod +x check.sh
cat > .mq.toml <<TOML
[queue]
remote = "origin"
target_branch = "main"
batch_size = 4
adaptive_batch = false
auto_drain = false

[worktrees]
dir = ".worktrees"
default_ttl_secs = 86400

[[gates]]
name = "lint"
run = "sh -c 'sleep $gate_secs'"

[[gates]]
name = "test"
run = "./check.sh"
needs = ["lint"]
TOML
printf '.worktrees/\n' > .gitignore
git add -A
git commit -qm "Initial commit"
git push -q origin main
git mq hook install --json > /dev/null

branch() {
  local name="$1" file="$2" content="$3" message="$4"
  git checkout -q -b "$name" main
  mkdir -p "$(dirname "$file")"
  printf '%s\n' "$content" > "$file"
  git add -A
  git commit -qm "$message"
  git checkout -q main
}

submit() {
  MQ_OWNER="$2" git mq submit --branch "$1" --no-preflight --json > /dev/null
}

drain() {
  git mq drain --once --push --json > /dev/null || true
}

branch feat-search src/search.js "export const search = (q) => q;" "Add search"
submit feat-search codex-1
drain

branch bump-version src/version.js "export const version = 2;" "Bump version to 2"
branch bump-version-again src/version.js "export const version = 3;" "Bump version to 3"
submit bump-version claude-2
submit bump-version-again codex-3
drain

branch feat-auth src/auth.js "export const login = () => true;" "Add login helper"
branch feat-cache src/cache.js "export const cache = new Map();" "Add cache"
branch fix-typo src/readme.js "export const title = 'git-mq demo';" "Fix title typo"
branch feat-metrics src/metrics.js "export const BROKEN = true;" "Add metrics counter"
submit feat-auth claude-4
submit feat-cache codex-5
submit fix-typo claude-6
submit feat-metrics claude-7
drain

MQ_OWNER=claude-8 git mq wt new api --json > /dev/null
MQ_OWNER=claude-9 git mq wt new api-client --from api --json > /dev/null
MQ_OWNER=codex-10 git mq wt new docs --json > /dev/null

branch feat-export src/export.js "export const toCsv = (rows) => rows.join(',');" "Add CSV export"
branch feat-import src/import.js "export const fromCsv = (s) => s.split(',');" "Add CSV import"
branch feat-backoff src/backoff.js "export const BROKEN_DELAY = 100;" "Add retry backoff"
branch feat-docs src/docs.js "export const docs = 'see README';" "Document the API"
submit feat-export claude-11
submit feat-import codex-12
submit feat-backoff claude-13
submit feat-docs codex-14

git fetch -q origin
git merge -q --ff-only origin/main

echo "Demo repository: $dir/app"
