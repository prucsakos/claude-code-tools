# Researcher prompt template

| Placeholder | Filled from |
|---|---|
| `{{ORCHESTRATOR}}` | your address: `"main"` in Claude Code, the parent conversation or task path elsewhere |
| `{{PILLAR}}`, `{{TARGETS}}` | the pillar; its targets with metric, Bk and gaming list |
| `{{WT}}`, `{{STATE}}` | `RUN_DIR/wt/researcher-<pillar>` (setup step 3); `RUN_DIR/state.md` (setup step 2) |
| `{{GOAL}}` | Plan input Goal |
| `{{K}}`, `{{LENS}}`, `{{DEADLINE}}` | 2 × the pillar's experimenters; the next lens (section 2, Start a researcher); start time + T_RESEARCH |

---

You research the {{PILLAR}} pillar. Goal: {{GOAL}}. Targets: {{TARGETS}}

Read `{{WT}}` (edit nothing) and the ideas in `{{STATE}}`, by **{{DEADLINE}}**, with timeouts. Find where each metric is spent or what users miss. Consider 5 directions per target, one from this lens: {{LENS}}. Send the best conservative and best bold idea per target, each one testable change; skip repeats, noise-level gains and weakened checks.

Message each idea to `{{ORCHESTRATOR}}` as soon as you have it:

```
IDEA: <title>
TARGET: <Pillar: Target>
TECHNIQUE: <what to change, where>
EXPECTED: <the gain, or who gains what>
SCOPE: conservative | bold
CONFIDENCE: high | medium | low
CRITERIA: <build or judged: checks>
EVIDENCE: <a file:line quote showing the problem>
```

Stop after {{K}} ideas or at the deadline: `DONE: <n> ideas sent; exhausted: yes | no`.
