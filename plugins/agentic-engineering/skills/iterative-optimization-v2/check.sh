#!/usr/bin/env bash
# Structural self-check of this skill's Markdown: SKILL.md frontmatter, prompt placeholders,
# section references and reply literals. Run it after editing any file here.
# Prints one "FAIL <file>: <reason>" line per defect and exits 1, or OK and exits 0.
# Every awk program strips CRs, for CRLF checkouts.
set -u

dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

check_frontmatter() {
  awk -v folder="${dir##*/}" '
    function value(line) { sub(/^[a-z]+:[ \t]*/, "", line); sub(/[ \t]+$/, "", line); return line }
    { sub(/\r$/, "") }
    NR == 1 { if ($0 != "---") exit; next }
    $0 == "---" { closed = 1; exit }
    /^name:/ { name = value($0) }
    /^description:/ { desc = value($0) }
    END {
      if (!closed) { print "FAIL SKILL.md: no frontmatter between two --- lines at the top"; exit 1 }
      bad = 0
      if (name != folder) { print "FAIL SKILL.md: frontmatter name is \"" name "\", but the folder is \"" folder "\""; bad = 1 }
      if (length(desc) < 1 || length(desc) > 1024) { print "FAIL SKILL.md: frontmatter description has " length(desc) " characters, not 1 to 1024"; bad = 1 }
      exit bad
    }' "$dir/SKILL.md"
}

# In each *-prompt.md, the {{X}} below the first --- line and those listed in the placeholder
# table above it must be the same.
check_prompt_placeholders() {
  local file status=0
  for file in "$dir"/*-prompt.md; do
    awk -v file="${file##*/}" '
      function collect(text, set) {
        while (match(text, /[{][{][A-Za-z0-9_]+[}][}]/)) {
          set[substr(text, RSTART, RLENGTH)] = 1
          text = substr(text, RSTART + RLENGTH)
        }
      }
      { sub(/\r$/, "") }
      !below && $0 == "---" { below = 1; next }
      # Above the --- line, a placeholder is listed only in the first cell of a table row.
      !below && /^\|/ { split($0, cells, "|"); collect(cells[2], listed); next }
      below { collect($0, used) }
      END {
        if (!below) { print "FAIL " file ": no --- line separates the placeholder table from the prompt"; exit 1 }
        bad = 0
        for (p in used) if (!(p in listed)) { print "FAIL " file ": " p " is used in the prompt but not listed in its placeholder table"; bad = 1 }
        for (p in listed) if (!(p in used)) { print "FAIL " file ": " p " is listed in the placeholder table but not used in the prompt"; bad = 1 }
        exit bad
      }' "$file" || status=1
  done
  return "$status"
}

check_section_references() {
  awk '
    FNR == 1 { file = FILENAME; sub(/.*\//, "", file) }
    { sub(/\r$/, "") }
    file == "SKILL.md" && /^## [0-9]+\. / { number = $2; sub(/\.$/, "", number); heading[number] = 1 }
    {
      text = tolower($0)
      while (match(text, /section [0-9]+/)) {
        # Skip words that only end in "section", such as "subsection".
        if (RSTART == 1 || substr(text, RSTART - 1, 1) !~ /[a-z]/) {
          refs++
          ref_file[refs] = file; ref_line[refs] = FNR
          ref_number[refs] = substr(text, RSTART + 8, RLENGTH - 8)
        }
        text = substr(text, RSTART + RLENGTH)
      }
    }
    END {
      bad = 0
      for (i = 1; i <= refs; i++) if (!(ref_number[i] in heading)) {
        print "FAIL " ref_file[i] ": line " ref_line[i] " refers to section " ref_number[i] ", but SKILL.md has no \"## " ref_number[i] ".\" heading"
        bad = 1
      }
      exit bad
    }' "$dir"/*.md
}

# Every reply literal in SKILL.md (a backticked `FIELD: value`, or a bare status such as
# `timeout-partial`) must be defined by a role reply: the last fenced block of a *-prompt.md,
# or a backticked one-line `FIELD: a | b` outside the blocks.
check_reply_contract() {
  awk '
    function add_reply_line(line,   parts, n, i, field, value, alts, m, j, alt) {
      n = split(line, parts, /; /)
      for (i = 1; i <= n; i++) {
        if (!match(parts[i], /^[ \t]*[A-Za-z_]+: /)) continue
        field = parts[i]; sub(/^[ \t]*/, "", field); sub(/:.*/, "", field)
        value = parts[i]; sub(/^[ \t]*[A-Za-z_]+: /, "", value)
        fields[field] = 1
        m = split(value, alts, / [|] /)
        for (j = 1; j <= m; j++) {
          # An alternative is its words before a placeholder or a dash: "no (<reason>)" is "no".
          alt = alts[j]; sub(/ — .*/, "", alt); sub(/[ \t]*[(<].*/, "", alt); sub(/[ \t]+$/, "", alt)
          values[field, alt] = 1; any_value[alt] = 1
        }
      }
    }
    FNR == 1 { file = FILENAME; sub(/.*\//, "", file); fence = 0; delete block; block_lines = 0 }
    FNR == 1 && file ~ /-prompt[.]md$/ { role = file; sub(/-prompt[.]md$/, "", role); roles[role] = 1 }
    { sub(/\r$/, "") }
    file != "SKILL.md" && /^```/ {
      if (fence) { for (i = 1; i <= block_lines; i++) last_block[file, i] = block[i]; last_lines[file] = block_lines; delete block; block_lines = 0 }
      fence = !fence; next
    }
    file != "SKILL.md" && fence { block[++block_lines] = $0; next }
    file != "SKILL.md" {
      text = $0
      while (match(text, /`[A-Z_]+: [^`]* [|] [^`]*`/)) {
        add_reply_line(substr(text, RSTART + 1, RLENGTH - 2))
        text = substr(text, RSTART + RLENGTH)
      }
      next
    }
    file == "SKILL.md" && !replies_read {
      for (key in last_lines) for (i = 1; i <= last_lines[key]; i++) add_reply_line(last_block[key, i])
      replies_read = 1
    }
    file == "SKILL.md" {
      text = $0
      while (match(text, /`[^`]+`/)) {
        literal = substr(text, RSTART + 1, RLENGTH - 2)
        text = substr(text, RSTART + RLENGTH)
        if (match(literal, /^[A-Za-z_]+: /)) {
          field = literal; sub(/:.*/, "", field)
          value = literal; sub(/^[A-Za-z_]+: /, "", value)
          # A reply literal has an upper-case field, a known field, or a yes/no value.
          if (field !~ /^[A-Z][A-Z_]*$/ && !(field in fields) && value !~ /^(yes|no)$/) continue
          if (!((field, value) in values)) { print "FAIL SKILL.md: line " FNR ": " literal " — no role reply defines it"; bad = 1 }
        } else if (literal ~ /^[a-z]+(-[a-z]+)+$/ && !(literal in any_value)) {
          # A bare status is a hyphenated word; one that starts with a role name is an agent name.
          split(literal, words, "-")
          if (!(words[1] in roles)) { print "FAIL SKILL.md: line " FNR ": " literal " — no role reply defines it"; bad = 1 }
        }
      }
    }
    END { exit bad }' "$dir"/*-prompt.md "$dir/SKILL.md"
}

if [ ! -f "$dir/SKILL.md" ]; then
  echo "FAIL SKILL.md: not found in $dir"
  exit 1
fi

status=0
check_frontmatter || status=1
check_prompt_placeholders || status=1
check_section_references || status=1
check_reply_contract || status=1
if [ "$status" -eq 0 ]; then
  echo OK
fi
exit "$status"
