#!/usr/bin/env bash
# Seeded-defect test: proves each self-check still catches its defect class. Run it after
# editing a check script or the skill's layout; to cover a new defect class, add a table row.
# Prints "OK (<n> seeds caught)" and exits 0; else one MISSED or FAIL line per problem and
# exits 1.
set -u

dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
# The copy keeps the folder name, which check.sh compares.
copy="$work/${dir##*/}"

# seed | file in the skill | sed edit | check that must FAIL | text its output must contain
# No field may contain "|". The edits stay POSIX sed, so they also run with BSD sed.
seeds='
unlisted-placeholder  | experimenter-prompt.md | $ s/$/ {{SEED_UNLISTED}}/                 | check.sh        | {{SEED_UNLISTED}}
unknown-section       | pillars.md             | $ s/$/ See section 99./                   | check.sh        | section 99
removed-reply-field   | integrator-prompt.md   | /^MERGED: /d                              | check.sh        | MERGED: yes
renumbered-setup-step | SKILL.md               | /^## 1\. /,/^## 2\. / s/^4\. /4) /        | source-check.sh | setup step 4
renamed-frontmatter   | SKILL.md               | 1,/^name: / s/^name: /name: seeded-/      | check.sh        | seeded-
'
# Strip the blanks around the fields.
seeds=$(printf '%s\n' "$seeds" | sed -e 's/[[:space:]]*|[[:space:]]*/|/g' -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')

fresh_copy() {
  rm -rf "$copy"
  cp -R "$dir" "$copy"
}

# Every check the table names must pass on the unmodified copy, or a seed result means nothing.
fresh_copy
checks=$(printf '%s\n' "$seeds" | awk -F'|' 'NF >= 5 { print $4 }' | sort -u)
for check in $checks; do
  if ! output=$(bash "$copy/$check" 2>&1); then
    echo "FAIL $check fails on the unmodified skill:"
    printf '%s\n' "$output"
    exit 1
  fi
done

caught=0
status=0
while IFS='|' read -r seed file edit check expect; do
  [ -n "$seed" ] || continue
  fresh_copy
  # Compare with an empty sed edit, not with the file: some sed builds drop CRs, so the output
  # can differ from a CRLF file even when the edit matched nothing.
  sed -e '' "$copy/$file" > "$work/unseeded"
  if ! sed -e "$edit" "$copy/$file" > "$work/seeded" || cmp -s "$work/seeded" "$work/unseeded"; then
    echo "FAIL seed did not apply: $seed"
    status=1
    continue
  fi
  mv "$work/seeded" "$copy/$file"
  output=$(bash "$copy/$check" 2>&1 < /dev/null)
  check_status=$?
  if [ "$check_status" -ne 1 ]; then
    echo "MISSED $seed: $check exited $check_status"
    status=1
  elif ! printf '%s\n' "$output" | grep -qF -- "$expect"; then
    echo "MISSED $seed: $check exited 1 without a line containing \"$expect\""
    status=1
  else
    caught=$((caught + 1))
  fi
done <<EOF
$seeds
EOF

if [ "$status" -eq 0 ]; then
  echo "OK ($caught seeds caught)"
fi
exit "$status"
