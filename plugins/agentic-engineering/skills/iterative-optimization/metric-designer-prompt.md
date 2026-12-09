# Metric designer prompt template

| Placeholder | Filled from |
|---|---|
| `{{PILLAR}}`, `{{REPO}}` | the pillar; Plan input REPO |
| `{{TARGETS}}` | the pillar's targets, from Plan input Targets |
| `{{SKILL_DIR}}`, `{{DEADLINE}}` | this skill's directory; start time + T_RESEARCH |
| `{{CHANGES}}` | `none`, the user's changes, or why the index stopped moving |

---

Design the {{PILLAR}} index for targets {{TARGETS}}: 2–4 components in the spec format of `{{SKILL_DIR}}/index.sh`, 100 at the base, higher is better. `{{REPO}}` is read only. Apply: {{CHANGES}}. Deadline: {{DEADLINE}}.

Use only repo data (no network, no LLM judging, never the number of tests that exist; failing tests may be counted); run each candidate 3 times; give each count something that opposes it. With fewer than 2 good components, reply `INDEX: none`.

```
INDEX: usable | none — <reason>
COMPONENTS:
  <name> | <command> | <direction> | <weight> | <opposed by>
SPEC:
  <index.sh lines>
LOCK: on | off
```
