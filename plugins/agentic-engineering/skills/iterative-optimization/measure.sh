#!/usr/bin/env bash
# Runs a command several times and prints one value per run: its wall seconds (time) or the
# last number on its stdout (stdout). A run over <timeout_s> prints TIMEOUT and ends the
# measurement; a non-zero exit prints "FAIL <code>". With a lockdir, only one measurement on
# the machine runs at a time, so parallel experimenters do not slow each other down.
set -u

if [ $# -ne 6 ]; then
  echo "usage: bash measure.sh <workdir> <runs> <timeout_s> <time|stdout> <lockdir|none> <command>" >&2
  exit 2
fi
workdir=$1 runs=$2 limit=$3 mode=$4 lockdir=$5 cmd=$6

cd "$workdir" || exit 2
for _ in $(seq "$runs"); do
  if [ "$lockdir" != none ]; then
    until mkdir "$lockdir" 2>/dev/null; do
      # No holder keeps the lock longer than one run's timeout: an older lock is stale.
      age=$(($(date +%s) - $(stat -c %Y "$lockdir" 2>/dev/null || date +%s)))
      if [ "$age" -gt $((limit + 30)) ]; then rm -rf "$lockdir"; fi
      sleep 1
    done
  fi
  start=$(date +%s.%N)
  out=$(timeout "$limit" bash -c "$cmd" 2>/dev/null)
  code=$?
  end=$(date +%s.%N)
  if [ "$lockdir" != none ]; then rm -rf "$lockdir"; fi

  if [ "$code" -eq 124 ]; then echo TIMEOUT; break; fi
  if [ "$code" -ne 0 ]; then echo "FAIL $code"; continue; fi
  if [ "$mode" = time ]; then
    awk -v s="$start" -v e="$end" 'BEGIN { printf "%.3f\n", e - s }'
  else
    value=$(printf '%s\n' "$out" | grep -Eo '[-+]?[0-9]*\.?[0-9]+([eE][-+]?[0-9]+)?' | tail -n 1)
    echo "${value:-FAIL no-number}"
  fi
done
