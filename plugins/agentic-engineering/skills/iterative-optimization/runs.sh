#!/usr/bin/env bash
# Prints R, the measurement runs per side, so that R runs fit in T_TEST and all queued
# measurements fit in half of T_ITER:
#   R = clamp(min(floor(T_TEST / run), floor(T_ITER / (2 * S * L * run))), 1, 5)
# Usage: bash runs.sh <t_test_s> <t_iter_s> <run_s> <S> <L>
#   run_s  median seconds of one base run
#   S      sides an experimenter measures: 1 with the lock, else 2
#   L      agents sharing the lock
# Exit 2: usage error, or a value that is not a positive number.
set -u

if [ $# -ne 5 ]; then
  echo "usage: bash runs.sh <t_test_s> <t_iter_s> <run_s> <S> <L>" >&2
  exit 2
fi

awk -v t="$1" -v i="$2" -v r="$3" -v s="$4" -v l="$5" 'BEGIN {
  number = "^[0-9]*[.]?[0-9]+$"
  if (t !~ number || i !~ number || r !~ number || s !~ number || l !~ number || t * i * r * s * l == 0) {
    print "runs.sh: every value must be a positive number" > "/dev/stderr"
    exit 2
  }
  by_test = int(t / r)
  by_iter = int(i / (2 * s * l * r))
  n = by_test < by_iter ? by_test : by_iter
  print (n < 1 ? 1 : (n > 5 ? 5 : n))
}'
