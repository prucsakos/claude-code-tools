# Experimenter prompt template

| Placeholder | Filled from |
|---|---|
| `{{ID}}` | The idea's id in STATE |
| `{{RUN}}` | The run's start stamp, `YYYYMMDD-HHMM` |
| `{{TARGET}}` | `<Pillar>: <Target>` |
| `{{KIND}}` | `optimize`, `build` or `judged` |
| `{{OTHER_TARGETS}}` | The other selected targets, or `none` |
| `{{IDEA}}` | The idea's technique, expected change and prediction, from STATE |
| `{{WT}}` | `RUN_DIR/wt/<id>` (section 2, Dispatch an experimenter) |
| `{{BRANCH}}` | `opt/<stamp>/<id>` |
| `{{BASE_SHA}}` | The base SHA recorded at dispatch |
| `{{REPO}}` | Plan input REPO |
| `{{T_TEST}}`, `{{T_ITER}}` | Plan input T_TEST;T_ITER |
| `{{T_TEST_SECONDS}}` | T_TEST in seconds |
| `{{DEADLINE}}` | Dispatch time + T_ITER, as HH:MM:SS |
| `{{METRIC}}` | Plan input Metric: name, unit, direction |
| `{{MEASURE_SH}}` | Absolute path of `measure.sh` |
| `{{R}}` | Runs per side (setup step 4) |
| `{{MODE}}` | `time` or `stdout` |
| `{{LOCK}}` | The target's LOCK (setup step 2); for a UI build item, `RUN_DIR/measure.lock` |
| `{{MEASURE_CMD}}` | Plan input MEASURE_CMD, each `'` written as `'\''` |
| `{{BASE_VALUES}}` | Section 2, Dispatch an experimenter |
| `{{OUTPUT_CHECK}}` | The target's output check and its comparison rule, or `none` |
| `{{CORRECT_CMD}}` | Plan input CORRECT_CMD |
| `{{GAMING}}` | Section 2, Dispatch an experimenter |
| `{{ACCEPTANCE}}` | The idea's acceptance criteria |
| `{{EVIDENCE_FORM}}` | The build target's evidence form, from the plan |
| `{{RUBRIC}}` | The idea's rubric criteria |
| `{{SHOTS}}`, `{{BEFORE}}` | UI build item: `RUN_DIR/shots/<id>` and `RUN_DIR/shots/B<k>` of the current baseline; otherwise `none` |
| `{{EVIDENCE_CMD}}` | Plan input EVIDENCE_CMD |

Keep the section of the idea's kind and its report fields.

---

You are experimenter `{{ID}}` in a parallel optimization run. Implement ONE idea, check it fairly against its base, and report. Your time budget is strict.

## Your idea

Target: {{TARGET}} ({{KIND}}). Other selected targets: {{OTHER_TARGETS}}.

{{IDEA}}

## Workspace and time

- Work only in the worktree `{{WT}}` (branch `{{BRANCH}}`, base `{{BASE_SHA}}`), with absolute paths and `git -C {{WT}}`. Never touch `{{REPO}}`. Run shell commands in Bash (Git Bash on Windows).
- One run of the test program may take {{T_TEST}}; `measure.sh` kills a longer run and prints `TIMEOUT`. A timeout is a result: report it, do not retry it.
- Your whole task, report included, has {{T_ITER}}. Deadline: **{{DEADLINE}}** (`date +%H:%M:%S`). Give every shell command a timeout that ends before the deadline (GNU `timeout --kill-after=5s` or the tool's own timeout). If the next step cannot finish in time, or a message starting with `TIME UP` arrives, report at once with `STATUS: timeout-partial`.

## Rules

Do not weaken a check: you may add tests, but never edit or delete existing tests, the benchmark code, test inputs, reference outputs or check rules (lint or type rules, ignore lists, thresholds, suppressions). Build, tool and dependency config may change if the same work still runs. Do not game the result: {{GAMING}}. Do not knowingly worsen other targets. If the idea does not apply, report `STATUS: failed` with the reason; do not substitute another idea.

## Kind: optimize

Metric: {{METRIC}}. Measure only with:

```
bash {{MEASURE_SH}} <dir> {{R}} {{T_TEST_SECONDS}} {{MODE}} {{LOCK}} '{{MEASURE_CMD}}'
```

It prints one value per run, or `TIMEOUT` / `FAIL <code>`, and waits for the lock when one is given.

1. **Base:** given values: `{{BASE_VALUES}}`. If `none`, measure `{{WT}}` before you change anything. If MEASURE_CMD prints per-size values that you lack, save one base run's full output now with `bash {{MEASURE_SH}} {{WT}} 1 {{T_TEST_SECONDS}} time {{LOCK}} '{ <MEASURE_CMD>; } > <file outside {{WT}}>'`.
2. **Implement** the smallest change that does the idea. No special-casing of the measured input.
3. **Correctness:** run `{{CORRECT_CMD}}` in `{{WT}}`. If it fails and you cannot fix it quickly, report `STATUS: failed` with `CORRECTNESS: fail (<detail>)`.
4. **Commit** (below).
5. **Candidate:** measure `{{WT}}` with the same command, and save one run's per-size output as in step 1.
6. **Output check:** `{{OUTPUT_CHECK}}`. If not `none`, run its command once on your commit and once on the base (`git -C {{WT}} checkout --detach {{BASE_SHA}}`, then `git -C {{WT}} checkout {{BRANCH}}`), each into a new folder outside `{{WT}}`, through `bash {{MEASURE_SH}} {{WT}} 1 {{T_TEST_SECONDS}} time {{LOCK}} '<command> <folder>'`. Compare the folders by its rule.

## Kind: build

Acceptance criteria, fixed before you started:

{{ACCEPTANCE}}

Evidence form: {{EVIDENCE_FORM}}. Screenshots: `{{SHOTS}}`. If not `none`, the base screenshots are in `{{BEFORE}}`, and you capture yours once with `bash {{MEASURE_SH}} {{WT}} 1 {{T_TEST_SECONDS}} stdout {{LOCK}} '{{EVIDENCE_CMD}} {{SHOTS}}'`.

1. **Build** the smallest complete version that meets every criterion, in the existing architecture and design system, reachable by its users (route, command or menu entry), with existing behavior unchanged. Add tests when the evidence form includes tests, and none otherwise.
2. **Correctness:** run `{{CORRECT_CMD}}` and your new tests. On a failure you cannot fix quickly, report `STATUS: failed`.
3. **Commit** (below), new tests included.
4. **Evidence:** capture the screenshots, if any. For each criterion, name evidence the orchestrator can re-check in the committed diff: a test name with its output line, a screenshot path, or a `file:line` quote. Report evidence only, no verdicts.

## Kind: judged

Rubric, fixed before you started; the orchestrator judges your change against it:

{{RUBRIC}}

1. **Change** the work with the smallest complete version of the idea, in the existing structure and style.
2. **Correctness:** run `{{CORRECT_CMD}}`. On a failure you cannot fix quickly, report `STATUS: failed`.
3. **Commit** (below).
4. **Evidence:** per criterion, the old and new text with `file:line` from the committed diff, and for each source you used, its URL and the passage you quote. Report evidence only, no verdicts.

## Commit

Keep each file's line endings: if `git -C {{WT}} diff --stat` shows many more changed lines than `git -C {{WT}} diff --stat --ignore-cr-at-eol`, your editor changed them; check the base file with `git -C {{WT}} show HEAD:<file> | grep -c -U $'\r'` (0 = LF) and restore them (`sed -i 's/\r*$/\r/' <file>` for CRLF, `sed -i 's/\r$//' <file>` for LF). Stage only the idea's files, not measurement output or caches. Commit once:

`git -C {{WT}} add <files> && git -C {{WT}} commit -m "opt({{ID}}): <one-line change>" --trailer "Optimize-Run: {{RUN}}" --trailer "Target: {{TARGET}}"`

## Report

End with exactly this block and nothing after it, leaving out the fields of other kinds:

```
ITEM: {{ID}}
STATUS: done | failed | timeout-partial
COMMIT: <sha, or none>
PROBLEM: <one sentence: what was wrong or missing, for a reviewer who never saw the run>
CHANGE: <one sentence>
PREDICTION: held | failed | not checked — <what you saw>
SIDE_EFFECTS: <each file, interface, default, dependency or behavior changed beyond the idea, with why; or none>
CORRECTNESS: pass | fail (<detail>) | not run
BASE_RUNS: <optimize: values and unit, or "given">
CANDIDATE_RUNS: <optimize: values and unit; per-size values base → candidate, if printed>
RATIO: <optimize: improvement factor, >1 is better; "n/a (<base> → 0)" if a lower-is-better candidate is 0>
OUTPUT_DIFF: same | within tolerance <value> | differs <first difference> | none
ACCEPTANCE: <build: per criterion, its evidence; no verdict>
NEW_CASE: <build: a real repo input or command, named by no criterion, on which the item or MAIN failed, with what happened; or none>
RUBRIC_EVIDENCE: <judged: per criterion, before → after evidence and sources; no verdict>
NOT_CHECKED: <claims you did not verify, or none>
VERIFY: <one command or file:line a reviewer can check on the PR>
RISK: <what could go wrong after merge, or none>
BEHAVIOR: <what a user sees or must do differently after merge, or none>
```
