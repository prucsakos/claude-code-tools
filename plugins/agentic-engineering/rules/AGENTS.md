# Agentic Engineering — Passive Rules & Stage Router

These passive principles apply on **every** coding task automatically. Heavy multi-step procedures live in the ordered skills (`ae-00-orchestrate` through `ae-06-verify-on-main`) and load on demand.

## Hard Human Boundaries (Never Violate)
- **NEVER merge pull requests.** Never run `gh pr merge`, never enable auto-merge, and never enforce merge policies. Merging is strictly a user-only action.
- **Vertical slicing is strictly opt-in.** Never split work into stacked PRs or propose PR stacks unless the user explicitly asks to slice vertically (or invokes `ae-03-vertical-slice`).

## Passive Engineering Hygiene (Always Active)
- **Root-cause only (Model 3):** Fix the actual cause of failures and flaky tests. Never add arbitrary retries, `sleep` waits, or unmeasured timeout bumps as band-aids.
- **Zero-suppression hygiene (Model 4):** Never silence type, lint, security, or test failures with `# noqa`, `# type: ignore`, `@ts-ignore`, `eslint-disable`, `// nolint`, or unconditional `.skip`. (Genuine environment guards such as `pytest.mark.skipif(not docker_available())` are fine.)
- **Prune as you go (Model 2):** Delete superseded, dead, or duplicate code paths in the same change instead of layering wrappers on top.
- **Behavioral tests & local verification (Models 5 & 6):** Ship negative/behavioral regression tests that exercise real boundaries (not tautological mocks). Open PRs as `--draft` while iterating, and run the repository's local CI lanes (e.g. `scripts/ci/lane.py` when present) before pushing.
- **Scannable PR descriptions (Model 3):** Keep the above-the-fold `## Summary` to ≤1,500 characters of plain-English behavior (*problem → root cause → fix → verified on merge with `main`*). Put long file inventories inside `<details>`.

## Tier Classification (Fix vs. Feature)
At the start of any non-trivial implementation task, state the classification in one line (the user may override in two words):

| Tier | Fix (Existing Behavior) | Feature (New Capability) |
|---|---|---|
| **T1 · Surgical** | Flaky test, typo/i18n, CVE bump, CI config, isolated single-path bug (≤200 LOC) | Tiny UI tweak, single config toggle, isolated helper (≤200 LOC) |
| **T2 · Standard** | Multi-file bugfix, API/UI state defect, runtime/connector fix | Normal feature, endpoint, connector behavior, UI flow |
| **T3 · High-Risk** | Security/auth/policy fix, data-erasure/retention bug, migration fix, cross-service regression | New auth/guard/permission surface, provenance rule, DB migration, sandbox change, or >500 LOC |
| **T4 · Frontier** | Systemic latency/throughput bottleneck, multi-client concurrency race, billing/budget drift | New fleet/scaling architecture, lease/slot/budget state machine, consensus/custody protocol |

## Ordered Active Skills (Standalone or Orchestrated)
Call `ae-00-orchestrate` to run the full staged-subagent pipeline automatically (currently configured to run all applicable stages across **T1–T4**, keeping tier labels for calibration), or invoke any stage directly:
- `ae-00-orchestrate` — End-to-end staged-subagent runner (`01` → Build → `04` → `05` → `06`)
- `ae-01-pre-flight` — Fix/Feature Pre-Flight Gate + explicit Non-Goals
- `ae-02-measure-and-prune` — Real before-benchmark + dead-code pruning audit
- `ae-03-vertical-slice` — **User-invoked ONLY:** Day-0 vertical PR stack planner
- `ae-04-formal-verify` — TLA+/TLC or Lean 4 invariant specification & proof
- `ae-05-adversarial-review` — Isolated worktree `Hunter → Skeptic → Mandatory Reproducer`
- `ae-06-verify-on-main` — Merge live `origin/main`, run local lanes, hygiene audit, ≤1,500c PR summary (never merges)
