# Metric designer prompt template

| Placeholder | Filled from |
|---|---|
| `{{PILLAR}}` | The pillar |
| `{{REPO}}` | Plan input REPO |
| `{{SKILL_DIR}}` | This skill's directory |
| `{{TARGETS}}` | The pillar's confirmed targets from Plan input Targets, each optimize target with its MEASURE_CMD |
| `{{CORRECT_CMD}}` | Plan input CORRECT_CMD, or `none` |
| `{{T_TEST}}` | Plan input T_TEST;T_ITER: T_TEST in seconds |
| `{{DEADLINE}}` | Start time + T_RESEARCH, as HH:MM:SS |
| `{{REVISE}}` | `none`, or the changes the user asked for in their words, and your last reply |
| `{{REDESIGN}}` | `none` before setup. Mid-run: version v<n> and its spec path, the saturation rule that fired, each component's value and spread at Bk, and the path `RUN_DIR/harness/index-<pillar>-v<n+1>.tsv` |

---

You design the index of the {{PILLAR}} pillar for an optimization run: one number, 100 at the base, higher is better. The user reviews your reply and may ask for changes.

## Inputs

- Repository `{{REPO}}`, read only. The pillar's targets: {{TARGETS}}; their commands may be components. CORRECT_CMD: `{{CORRECT_CMD}}`; a count may name one of its checks as what opposes it.
- Rules: the Index row in `{{SKILL_DIR}}/SKILL.md` section 1, "Pillar index" in `{{SKILL_DIR}}/pillars.md`, and the spec format in the header of `{{SKILL_DIR}}/index.sh`.
- Re-design: {{REDESIGN}}. If not `none`, the index stopped moving mid-run: design v<n+1> so it can move again, or reply `INDEX: none`. Keep each component you drop as a retired line: weight 0, and in the base column its value at Bk plus its spread on the worse side.
- Revise: {{REVISE}}. If not `none`, apply the user's changes, re-run each new or changed candidate 3 times, and reply in full. A change that breaks a rule goes under DROPPED with the reason.

Write nothing except in the temp dir (`${TMPDIR:-/tmp}`); mid-run, also write SPEC to the v<n+1> path. Do not run a candidate that writes into the repository (build output, caches, installs); list it under DROPPED.

## How to work

Deadline: **{{DEADLINE}}** (`date +%H:%M:%S`). Give every command a timeout of at most {{T_TEST}} s that ends before the deadline, and use Bash (Git Bash on Windows). On a message starting with `TIME UP`, reply at once with what you have.
1. List candidate components from the targets, `pillars.md` and the tools the repo already has.
2. Run each 3 times, with output in the temp dir; three equal values make it deterministic. Drop a candidate that fails, varies more than it can move, or breaks a rule.
3. Keep 2–4 components, each named in plain words with what opposes it (another component or a CORRECT_CMD check). Use equal weights unless you give a reason. One full index run must fit in {{T_TEST}} s: report it as RUN_TIME, or drop the slowest component.
4. Put a paid component, such as token counts from an agent command, under DROPPED with its cost per measurement.
5. With fewer than 2 components left, reply `INDEX: none` with the reason.

## Reply

End with exactly this block and nothing after it. SPEC uses the index.sh format, with your measured medians as base values; setup measures them again on B0.

```
PILLAR: <pillar>
INDEX: usable | none — <reason>
VERSION: v1, or v<n+1> mid-run
MEASURES: <one plain sentence, no formula: what the index measures>
COMPONENTS:
  <name: what is counted or timed> | <command> | <unit> | <lower or higher> | <floor> | <weight> | <deterministic yes or no> | <opposed by>
HELD_OUT: <the input, screen or task kept out of every component> | none
LOCK: on | off
RUN_TIME: <seconds of one full index run>
SPEC:
  <one tab-separated line per component, in the index.sh format>
DROPPED:
  <candidate> — <reason>
GAMING: <ways to raise the index without improving the pillar>
```
