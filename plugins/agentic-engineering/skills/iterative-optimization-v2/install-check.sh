#!/usr/bin/env bash
# Compares this skill folder with its installed copies (Antigravity CLI, Claude Code plugin
# cache, Codex), or with INSTALLED_SKILL_DIR when set. CRs are ignored. It changes nothing.
# Prints "installed copy matches (..)" and exits 0; one "FAIL <file>: <reason>" line per
# differing, missing or extra file and exits 1; "not installed" and exits 2.
set -u

repo_copy=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
skill=agentic-engineering/skills/iterative-optimization-v2
targets=()

if [ -n "${INSTALLED_SKILL_DIR:-}" ]; then
  if [ ! -d "$INSTALLED_SKILL_DIR" ]; then
    echo "not installed at $INSTALLED_SKILL_DIR"
    exit 2
  fi
  targets+=("$INSTALLED_SKILL_DIR")
else
  agy_copy="${AGY_CONFIG_DIR:-$HOME/.gemini/config}/plugins/$skill"
  [ -d "$agy_copy" ] && targets+=("$agy_copy")

  cache_root="${CLAUDE_PLUGINS_DIR:-$HOME/.claude/plugins}/cache/prucsakos-tools/agentic-engineering"
  if [ -d "$cache_root" ]; then
    latest=$(ls -1d "$cache_root"/*/skills/iterative-optimization-v2 2>/dev/null | LC_ALL=C sort | tail -n 1)
    [ -n "$latest" ] && [ -d "$latest" ] && targets+=("$latest")
  fi

  codex_copy="${CODEX_PLUGINS_DIR:-$HOME/.codex/plugins}/$skill"
  [ -d "$codex_copy" ] && targets+=("$codex_copy")
fi

if [ "${#targets[@]}" -eq 0 ]; then
  echo "not installed (checked Antigravity, Claude Code plugin cache, and Codex plugin paths)"
  exit 2
fi

scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT

# Relative file paths, sorted for comm.
list_files() {
  (cd "$1" && find . -type f | sed 's|^\./||' | LC_ALL=C sort)
}
# files <comm option>: only in the repo (-23), only installed (-13) or in both (-12).
files() {
  LC_ALL=C comm "$1" "$scratch/repo" "$scratch/installed"
}
fail() {
  echo "FAIL $installed/$file: $1"
  failures=$((failures + 1))
}
list_files "$repo_copy" > "$scratch/repo"

failures=0
for installed in "${targets[@]}"; do
  list_files "$installed" > "$scratch/installed"

  while IFS= read -r file; do
    fail "missing from the installed copy"
  done < <(files -23)

  while IFS= read -r file; do
    fail "extra file in the installed copy, not in the repo"
  done < <(files -13)

  while IFS= read -r file; do
    if ! cmp -s <(tr -d '\r' < "$repo_copy/$file") <(tr -d '\r' < "$installed/$file"); then
      fail "differs from the repo copy"
    fi
  done < <(files -12)
done

if [ "$failures" -gt 0 ]; then exit 1; fi
echo "installed copy matches ($(grep -c '' "$scratch/repo") files across ${#targets[@]} install(s))"
