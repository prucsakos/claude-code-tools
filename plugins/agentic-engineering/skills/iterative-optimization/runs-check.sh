#!/usr/bin/env bash
# Self-test of runs.sh. Usage: bash runs-check.sh [runs.sh to test]
# Prints one "FAIL <case>: expected .. got .." line per broken case and exits 1, or OK and exits 0.
set -u

here=$(cd "$(dirname "$0")" && pwd)
runs=${1:-$here/runs.sh}
failures=0

check() {
  if [ "$2" != "$3" ]; then
    echo "FAIL $1: expected $(printf %q "$2") got $(printf %q "$3")"
    failures=$((failures + 1))
  fi
}

# CRs dropped for Windows Git Bash.
runs() {
  bash "$runs" "$@" 2>/dev/null | tr -d '\r'
}

# T_TEST 300 s, T_ITER 600 s throughout.
check upper-clamp 5 "$(runs 300 600 10 1 1)"
check lower-clamp 1 "$(runs 300 600 100 2 2)"
check test-term-limits 2 "$(runs 300 6000 120 1 1)"
check iter-term-limits 3 "$(runs 300 600 50 1 2)"
check both-terms-equal 4 "$(runs 300 600 75 1 1)"
check fractional-run 5 "$(runs 300 600 0.5 2 3)"

bash "$runs" 300 600 >/dev/null 2>&1
check usage "exit 2" "exit $?"
bash "$runs" 300 600 0 1 1 >/dev/null 2>&1
check zero-run "exit 2" "exit $?"
bash "$runs" 300 600 abc 1 1 >/dev/null 2>&1
check not-a-number "exit 2" "exit $?"

if [ "$failures" -gt 0 ]; then exit 1; fi
echo OK
