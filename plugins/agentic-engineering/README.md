# `agentic-engineering` Plugin

Cross-tool plugin (**Antigravity CLI**, **Claude Code**, **Codex**) encoding six empirical thinking models into a two-layer system:

1. **Passive Layer (`rules/AGENTS.md`)** — always active:
   - **Never merge** (strictly user-only action).
   - **Vertical slicing strictly opt-in** (only when you explicitly ask).
   - Root-cause only (no retries/sleeps), zero linter/type suppressions, prune dead code, behavioral tests, `--draft` PRs, local CI lanes, ≤1,500-char behavioral PR summaries, and `T1–T4 × Fix vs. Feature` classification.
2. **Ordered Active Skills (`skills/00-` → `skills/06-`)** — callable standalone *or* automatically driven by `ae-00-orchestrate` via fresh role-scoped subagents:
   - `ae-00-orchestrate` — End-to-end staged-subagent runner (currently runs all stages across all tiers in calibration mode, keeping tier labels; `ae-03-vertical-slice` stays opt-in only)
   - `ae-01-pre-flight` — Fix vs. Feature Pre-Flight Gate + Explicit Non-Goals
   - `ae-02-measure-and-prune` — Real before-benchmark + dead-code pruning audit
   - `ae-03-vertical-slice` — **Opt-in only:** Day-0 stacked vertical PR plan
   - `ae-04-formal-verify` — TLA+/TLC or Lean 4 invariant proof + 1:1 runtime mapping
   - `ae-05-adversarial-review` — Isolated worktree `Hunter → Skeptic → Mandatory Reproducer`
   - `ae-06-verify-on-main` — Merge live `origin/main`, local lanes, hygiene audit, ≤1,500c PR summary (never merges)

## Compatibility & Install

- **Antigravity CLI (`agy`):** Copy or link this folder to `~/.gemini/config/plugins/agentic-engineering` (or `.agents/plugins/agentic-engineering` in a workspace). Antigravity loads `rules/AGENTS.md` and `skills/*/SKILL.md` natively (and ignores `hooks/hooks.json`, preventing duplicate rule injection).
- **Claude Code (`cc`):** Registered in `.claude-plugin/marketplace.json`. Claude Code loads `skills/*/SKILL.md` natively and runs `hooks/hooks.json` (`SessionStart`) to inject `rules/AGENTS.md`.
- **Codex:** Uses `.codex-plugin/plugin.json` (`"skills": "./skills/"`, `"hooks": {}`). All 7 ordered skills load natively; for always-on passive rules in Codex outside `ae-00-orchestrate`, reference `rules/AGENTS.md` from your `~/.codex/AGENTS.md`.
