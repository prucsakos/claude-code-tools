#!/usr/bin/env bash
# Combines component metrics into one index, for use as a MEASURE_CMD: bash index.sh <spec.tsv>
# Spec: one tab-separated line per component; lines starting with # and empty lines are skipped.
#   name  direction  floor  weight  base  command
#   direction  lower or higher: which way is better
#   floor      > 0; a value below it counts as the floor, so a 0 never divides
#   weight     at most 0.5; weights sum to 1. 0 marks a retired component: base is then its
#              limit, and a value worse than the limit exits 3
#   base       the component's value on the base commit
#   command    the rest of the line, run with bash -c in the current directory; its value is
#              the last number it prints on stdout
# Ratio r = how many times better than base, capped to 1/4..4:
#   lower: max(base, floor) / max(value, floor)    higher: max(value, floor) / max(base, floor)
# index = 100 * exp(sum of weight * ln r): 100 at base, 200 when every component is twice as good.
# Prints "name=<value>" per component, then "index=<n>" (one decimal) as the last line.
# Exit: 0 ok; 1 a command fails or prints no number; 2 usage error or invalid spec, no command
# run; 3 a retired component is beyond its limit. Each failure prints one line on stderr.
set -u

number='[-+]?[0-9]*\.?[0-9]+([eE][-+]?[0-9]+)?'

invalid() {
  echo "index.sh: $1" >&2
  exit 2
}

fail() {
  echo "FAIL ${names[i]}: $1" >&2
  exit "$2"
}

# awk_true <condition on x> <x>: compares decimals, which bash arithmetic cannot.
awk_true() {
  awk -v x="$2" "BEGIN { x += 0; exit !($1) }"
}

[ $# -eq 1 ] || invalid "usage: bash index.sh <spec.tsv>"
[ -f "$1" ] || invalid "spec file not found: $1"

names=() directions=() floors=() weights=() bases=() commands=()
while IFS= read -r line || [ -n "$line" ]; do
  line=${line%$'\r'}
  case $line in '' | '#'*) continue ;; esac
  IFS=$'\t' read -r name direction floor weight base command <<<"$line"
  [ -n "$command" ] || invalid "$name: expected 6 tab-separated fields: name direction floor weight base command"
  case $direction in lower | higher) ;; *) invalid "$name: direction is '$direction', not lower or higher" ;; esac
  for field in floor weight base; do
    [[ ${!field} =~ ^$number$ ]] || invalid "$name: $field '${!field}' is not a number"
  done
  awk_true 'x > 0' "$floor" || invalid "$name: floor is $floor, must be above 0"
  awk_true 'x <= 0.5' "$weight" || invalid "$name: weight is $weight, must be at most 0.5"
  names+=("$name") directions+=("$direction") floors+=("$floor")
  weights+=("$weight") bases+=("$base") commands+=("$command")
done <"$1"

read -r weighted weight_sum < <(printf '%s\n' "${weights[@]}" \
  | awk '{ s += $1 } $1 > 0 { n++ } END { print n + 0, s }')
[ "$weighted" -ge 2 ] || invalid "the spec has $weighted weighted component(s), needs at least 2"
awk_true 'x >= 0.999 && x <= 1.001' "$weight_sum" || invalid "weights sum to $weight_sum, not 1"

rows=
for i in "${!names[@]}"; do
  out=$(bash -c "${commands[i]}") || fail "command exited $?" 1
  value=$(printf '%s\n' "$out" | grep -Eo -- "$number" | tail -n 1)
  [ -n "$value" ] || fail "command printed no number on stdout" 1
  echo "${names[i]}=$value"
  if awk_true 'x == 0' "${weights[i]}"; then
    if [ "${directions[i]}" = lower ]; then beyond="x > ${bases[i]}"; else beyond="x < ${bases[i]}"; fi
    awk_true "$beyond" "$value" && fail "$value beyond limit ${bases[i]}" 3
  fi
  rows+="${directions[i]} ${floors[i]} ${weights[i]} ${bases[i]} $value"$'\n'
done

printf '%s' "$rows" | awk '
  {
    direction = $1; floor_value = $2 + 0; weight = $3 + 0; base = $4 + 0; value = $5 + 0
    if (base < floor_value) base = floor_value
    if (value < floor_value) value = floor_value
    r = (direction == "lower") ? base / value : value / base
    if (r > 4) r = 4
    if (r < 0.25) r = 0.25
    sum += weight * log(r)
  }
  END { printf "index=%.1f\n", 100 * exp(sum) }'
