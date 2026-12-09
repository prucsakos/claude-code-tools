#!/usr/bin/env bash
# Runs every self-check here (check.sh and each *-check.sh, found by glob), each with stdin
# from /dev/null and, where `timeout` exists, a 300 s limit.
# Prints "== <script>" before each, then "OK (<n> checks)" and exits 0, or "FAIL: <names>" and
# exits 1. install-check.sh depends on the machine, not the repo: its exit 2 (not installed)
# and exit 1 (installed copy differs) are appended to the summary and never fail the run.
set -u

skill_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

if command -v timeout > /dev/null 2>&1; then
  run_check() { timeout 300 bash "$1" < /dev/null; }
else
  run_check() { bash "$1" < /dev/null; }
fi

passed=0
failed=()
install_note=""
for script in "$skill_dir"/check.sh "$skill_dir"/*-check.sh; do
  name=${script##*/}
  echo "== $name"
  run_check "$script"
  status=$?
  if [ "$status" -eq 0 ]; then
    passed=$((passed + 1))
  elif [ "$name" = install-check.sh ] && [ "$status" -eq 2 ]; then
    install_note="; install-check.sh skipped (not installed)"
  elif [ "$name" = install-check.sh ] && [ "$status" -eq 1 ]; then
    install_note="; install-check.sh differs (installed copy is not the repo's)"
  elif [ "$status" -eq 124 ]; then
    failed+=("$name(timeout)")
  else
    failed+=("$name")
  fi
done

if [ "${#failed[@]}" -gt 0 ]; then
  echo "FAIL: ${failed[*]}$install_note"
  exit 1
fi
echo "OK ($passed checks)$install_note"
