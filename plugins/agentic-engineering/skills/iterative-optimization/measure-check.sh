#!/usr/bin/env bash
# Self-test of measure.sh. Usage: bash measure-check.sh [measure.sh to test]
# Prints one "FAIL <case>: expected .. got .." line per broken case and exits 1, or OK and exits 0.
set -u

here=$(cd "$(dirname "$0")" && pwd)
measure=${1:-$here/measure.sh}
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
failures=0

check() {
  if [ "$2" != "$3" ]; then
    echo "FAIL $1: expected $(printf %q "$2") got $(printf %q "$3")"
    failures=$((failures + 1))
  fi
}

# CRs dropped for Windows Git Bash.
measure() {
  bash "$measure" "$scratch" "$@" | tr -d '\r'
}

check stdout "$(printf '1.5\n1.5')" "$(measure 2 5 stdout none 'echo x 1.5')"

out=$(measure 2 5 time none 'true')
numbers=$(printf '%s\n' "$out" | grep -Ec '^[0-9]+(\.[0-9]+)?$')
lines=$(printf '%s\n' "$out" | grep -c '')
check time "2 numeric lines of 2" "$numbers numeric lines of $lines"

check non-zero-exit "$(printf 'FAIL 3\nFAIL 3')" "$(measure 2 5 stdout none 'exit 3')"

# TIMEOUT ends the measurement: runs 2 and 3 must not happen.
check timeout "TIMEOUT" "$(measure 3 1 stdout none 'sleep 3')"

bash "$measure" "$scratch" 2 5 >/dev/null 2>"$scratch/usage.err"
code=$?
case $(head -n 1 "$scratch/usage.err") in
  usage:*) usage_line=present ;;
  *) usage_line=missing ;;
esac
check usage "exit 2, usage line present" "exit $code, usage line $usage_line"

# One run only: a second run would wait for a lock that was not released.
lock=$scratch/lock
out=$(measure 1 5 stdout "$lock" 'echo 7')
if [ -e "$lock" ]; then lock_state=left-behind; else lock_state=released; fi
check lock "7, released" "$out, $lock_state"

if [ "$failures" -gt 0 ]; then exit 1; fi
echo OK
