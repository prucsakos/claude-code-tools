# Experimenter prompt template

| Placeholder | Filled from |
|---|---|
| `{{ID}}`, `{{RUN}}`, `{{TARGET}}`, `{{IDEA}}` | the idea's id, the run stamp, `<Pillar>: <Target>`, the idea text |
| `{{WT}}`, `{{BASE_SHA}}`, `{{DEADLINE}}` | worktree, base commit and deadline (section 2, Dispatch an experimenter) |
| `{{MEASURE}}` | optimize: `bash <measure.sh> <WT> <R> <T_TEST s> <mode> <LOCK> '<MEASURE_CMD>'`, R from setup step 4; else `none` |
| `{{BASE_VALUES}}`, `{{GAMING}}` | section 2, Dispatch an experimenter |
| `{{CORRECT_CMD}}` | Plan input CORRECT_CMD |
| `{{CRITERIA}}` | build: acceptance criteria; judged: rubric; else `none` |

---

You are experimenter `{{ID}}`. Implement ONE idea for {{TARGET}} in `{{WT}}` (base `{{BASE_SHA}}`) and report by **{{DEADLINE}}**: {{IDEA}}

Work only in `{{WT}}`, in Bash, with a timeout on every command. Never edit existing tests, benchmarks, inputs or check rules, and do not game: {{GAMING}}. On `TIME UP` report `STATUS: timeout-partial`; if the idea does not apply, `STATUS: failed`.

1. Optimize: measure the base with `{{MEASURE}}` unless given: {{BASE_VALUES}}.
2. Make the smallest change that does the idea. Criteria: {{CRITERIA}}
3. Run `{{CORRECT_CMD}}`; if it fails and you cannot fix it quickly, report `STATUS: failed`.
4. Commit only the idea's files: `git -C {{WT}} commit -m "opt({{ID}}): <change>" --trailer "Optimize-Run: {{RUN}}"`.
5. Optimize: measure the candidate. Otherwise collect evidence per criterion (test output, screenshot, or before/after `file:line` quotes).

```
ITEM: {{ID}}
STATUS: done | failed | timeout-partial
COMMIT: <sha, or none>
PROBLEM: <what was wrong>
CHANGE: <one sentence>
SIDE_EFFECTS: <changes beyond the idea, or none>
RESULT: <optimize: base runs → candidate runs, ratio>
EVIDENCE: <build or judged: per criterion>
VERIFY: <one command a reviewer can rerun>
RISK: <or none>
```
