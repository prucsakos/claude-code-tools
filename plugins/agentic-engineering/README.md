# `agentic-engineering` Plugin

Cross-tool plugin (**Antigravity CLI**, **Claude Code**, **Codex**) bundling shared passive engineering guardrails with **two separate active skill sets**:

1. **Passive Layer (`rules/AGENTS.md`)** — always active:
   - **Never merge** (strictly user-only action).
   - **Vertical slicing strictly opt-in** (only when you explicitly ask).
   - Root-cause only (no production retries/sleeps), zero linter/type/test suppressions, prune dead code, behavioral tests, local CI lanes, and a router between the two skill sets.
2. **Skill Set 1 · Staged Delivery (`sd-00-orchestrate` → `sd-06-verify-on-main`)** — single-task engineering delivery & verification loop, callable standalone *or* automatically driven by `sd-00-orchestrate` via fresh role-scoped subagents:
   - `sd-00-orchestrate` — End-to-end staged-subagent runner (runs all stages across `T1–T4` in calibration mode; `sd-03-vertical-slice` stays opt-in only)
   - `sd-01-pre-flight` — Fix vs. Feature Pre-Flight Gate + Explicit Non-Goals
   - `sd-02-measure-and-prune` — Real before-benchmark + dead-code pruning audit
   - `sd-03-vertical-slice` — **Opt-in only:** Day-0 stacked vertical PR plan
   - `sd-04-formal-verify` — TLA+/TLC or Lean 4 invariant proof + 1:1 runtime mapping
   - `sd-05-adversarial-review` — Isolated worktree `Hunter → Skeptic → Mandatory Reproducer`
   - `sd-06-verify-on-main` — Merge live `origin/main`, local lanes, hygiene audit, ≤1,500c PR summary (never merges)
3. **Skill Set 2 · `iterative-optimization`** — continuous, parallel multi-pillar improvement engine:
   - Orchestrates per-pillar metric designers and researchers, `N` parallel experimenters in isolated git worktrees, and one batch integrator fast-forwarding a dedicated run branch (`optimize/<stamp>`) without touching `BASE`.
   - Supports three target kinds (`optimize` metrics & composite indices, `build` features/UI with tests & screenshots, and `judged` rubric work such as theses/research/fact-checks), strict time/spend budgets (`low`/`medium`/`high`), `auto` vs. `review` batch modes, mid-run steering (`status`, `set`, `idea`, `pause`, `resume`, `stop`, `stop now`, `End`), automatic regression reverts, and PR patch notes with Mermaid charts.
   - Works across **Antigravity CLI**, **Claude Code**, and **Codex** (with sequential fallback when subagent delegation is unavailable); requires a git repository and Bash (Git Bash on Windows).
   - Self-checks: run `bash plugins/agentic-engineering/skills/iterative-optimization/checks.sh` after editing any file in `skills/iterative-optimization/`.
   - Artifact audit: run `bash plugins/agentic-engineering/skills/iterative-optimization/footprint.sh <REPO>` to list run leftovers read-only.

## Compatibility & Install

| Host | Install | Invocation |
|---|---|---|
| **Antigravity CLI (`agy`)** | Copy or link this folder to `~/.gemini/config/plugins/agentic-engineering` (or `.agents/plugins/agentic-engineering` in a workspace). Loads `rules/AGENTS.md` and `skills/*/SKILL.md` natively (and ignores `hooks/hooks.json`, preventing duplicate rule injection). | Activate `sd-00-orchestrate`..`sd-06-verify-on-main` or `iterative-optimization` by name |
| **Claude Code (`cc`)** | Install from the `prucsakos-tools` marketplace (`claude plugin install agentic-engineering@prucsakos-tools`). Loads `skills/*/SKILL.md` natively and runs `hooks/hooks.json` (`SessionStart`) to inject `rules/AGENTS.md`. | `/agentic-engineering:sd-00-orchestrate`, `/agentic-engineering:sd-05-adversarial-review`, `/agentic-engineering:iterative-optimization` |
| **Codex** | Uses `.codex-plugin/plugin.json` (`"skills": "./skills/"`, `"hooks": {}`). All 8 skills load natively; for always-on passive rules outside explicit skill runs, reference `rules/AGENTS.md` from `~/.codex/AGENTS.md`. | `$sd-00-orchestrate`..`$sd-06-verify-on-main` or `$iterative-optimization` |
