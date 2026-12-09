#!/usr/bin/env bash
# Format self-check of this skill; run it after editing any of its files. Checks the Markdown
# tables of the .md files here and of the README.md section headed with the skill's name, and
# that no *.sh here has a CR byte (bash rejects a CRLF script) or fails "bash -n".
# Prints one "FAIL <file>:<line>: <reason>" line per defect and exits 1, or OK and exits 0.
set -u

dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
readme="$dir/../../README.md"

# check_tables <file> <heading text or empty>: every row needs as many cells as its header,
# counted as GitHub does (unescaped "|", outer "|" optional, fenced code skipped). With a text,
# only the section under the heading that contains it is checked.
check_tables() {
  awk -v file="${1##*/}" -v heading="$2" '
    function cells(row, n) {
      gsub(/\\\|/, "", row)
      sub(/^[ \t]+/, "", row); sub(/[ \t]+$/, "", row)
      n = gsub(/\|/, "|", row) + 1
      if (row ~ /^\|/) n--
      if (length(row) > 1 && row ~ /\|$/) n--
      return n
    }
    BEGIN { in_section = (heading == "") }
    { sub(/\r$/, "") }
    /^ ? ? ?(```|~~~)/ { fenced = !fenced; in_table = 0; next }
    fenced { next }
    heading != "" && /^#+ / {
      level = match($0, / /) - 1
      if (index($0, heading)) { in_section = 1; section_level = level }
      else if (in_section && level <= section_level) in_section = 0
      in_table = 0
      next
    }
    !in_section { next }
    /^[ \t]*$/ { in_table = 0; next }
    !in_table && /^[ \t]*\|/ { in_table = 1; want = cells($0); header = FNR; next }
    in_table && cells($0) != want {
      print "FAIL " file ":" FNR ": table row has " cells($0) " cells, its header (line " header ") has " want
      bad = 1
    }
    END { exit bad }' "$1"
}

check_line_endings() {
  local file=$1 line
  # Git for Windows awk drops CRs and its grep matches every line for a CR: tr makes CR a
  # byte that both keep.
  line=$(tr '\r' '\001' < "$file" | grep -a -n -m 1 $'\001' | cut -d: -f1)
  if [ -n "$line" ]; then
    echo "FAIL ${file##*/}:$line: CR line endings"
    return 1
  fi
}

check_syntax() {
  local file=$1 output
  output=$(bash -n "$file" 2>&1) && return 0
  # bash -n reports "<path>: line <n>: <message>"; keep the line number and the message.
  printf '%s\n' "$output" | sed -n "s|^.*: line \([0-9][0-9]*\): \(.*\)$|FAIL ${file##*/}:\1: bash -n: \2|p" | grep . ||
    echo "FAIL ${file##*/}:1: bash -n: $output"
  return 1
}

status=0
for file in "$dir"/*.md; do
  check_tables "$file" "" || status=1
done
if [ -f "$readme" ]; then
  check_tables "$readme" "\`${dir##*/}\`" || status=1
fi
for file in "$dir"/*.sh; do
  check_line_endings "$file" || status=1
  check_syntax "$file" || status=1
done
if [ "$status" -eq 0 ]; then
  echo OK
fi
exit "$status"
