#!/usr/bin/env bash
# Installed-copy drift check: compares this skill folder with installed plugin copies
# (Antigravity CLI, Claude Code plugin cache, Codex) or INSTALLED_SKILL_DIR when set.
# CRs are dropped before each compare, so a CRLF checkout or installed copy is not drift.
# It never copies or changes anything.
# Prints "installed copy matches (<n> files)" and exits 0; one "FAIL <file>: <reason>" line
# per differing, missing or extra file and exits 1; "not installed" and exits 2.
#
# Usage: bash plugins/agentic-engineering/skills/iterative-optimization/install-check.sh
set -u

repo_copy=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
targets=()

if [ -n "${INSTALLED_SKILL_DIR:-}" ]; then
  if [ ! -d "$INSTALLED_SKILL_DIR" ]; then
    echo "not installed at $INSTALLED_SKILL_DIR"
    exit 2
  fi
  targets+=("$INSTALLED_SKILL_DIR")
else
  agy_copy="${AGY_CONFIG_DIR:-$HOME/.gemini/config}/plugins/agentic-engineering/skills/iterative-optimization"
  [ -d "$agy_copy" ] && targets+=("$agy_copy")

  claude_cache_root="${CLAUDE_PLUGINS_DIR:-$HOME/.claude/plugins}/cache/prucsakos-tools/agentic-engineering"
  if [ -d "$claude_cache_root" ]; then
    latest_cc=$(ls -1d "$claude_cache_root"/*/skills/iterative-optimization 2>/dev/null | LC_ALL=C sort | tail -n 1)
    [ -n "$latest_cc" ] && [ -d "$latest_cc" ] && targets+=("$latest_cc")
  fi

  codex_copy="${CODEX_PLUGINS_DIR:-$HOME/.codex/plugins}/agentic-engineering/skills/iterative-optimization"
  [ -d "$codex_copy" ] && targets+=("$codex_copy")
fi

if [ "${#targets[@]}" -eq 0 ]; then
  echo "not installed (checked Antigravity, Claude Code plugin cache, and Codex plugin paths)"
  exit 2
fi

scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT

# list_files <dir>: the path of every file under <dir>, relative to it, sorted for comm.
list_files() {
  (cd "$1" && find . -type f | sed 's|^\./||' | LC_ALL=C sort)
}
list_files "$repo_copy" > "$scratch/repo"
file_count=$(grep -c '' "$scratch/repo")

failures=0
checked=0
for installed in "${targets[@]}"; do
  checked=$((checked + 1))
  list_files "$installed" > "$scratch/installed"

  while IFS= read -r file; do
    echo "FAIL $installed/$file: missing from the installed copy"
    failures=$((failures + 1))
  done < <(LC_ALL=C comm -23 "$scratch/repo" "$scratch/installed")

  while IFS= read -r file; do
    echo "FAIL $installed/$file: extra file in the installed copy, not in the repo"
    failures=$((failures + 1))
  done < <(LC_ALL=C comm -13 "$scratch/repo" "$scratch/installed")

  while IFS= read -r file; do
    if ! cmp -s <(tr -d '\r' < "$repo_copy/$file") <(tr -d '\r' < "$installed/$file"); then
      echo "FAIL $installed/$file: differs from the repo copy"
      failures=$((failures + 1))
    fi
  done < <(LC_ALL=C comm -12 "$scratch/repo" "$scratch/installed")
done

if [ "$failures" -gt 0 ]; then exit 1; fi
echo "installed copy matches ($file_count files across $checked install(s))"
