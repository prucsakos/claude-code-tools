# Agentic Engineering — Passive Rules & Skill-Set Router

These passive principles apply on **every** coding task automatically. Heavy multi-step procedures live in two separate skill sets bundled inside this plugin and load on demand:
1. **Staged Delivery (`sd-00-orchestrate` .. `sd-06-verify-on-main`)** — single-task delivery & adversarial/formal verification.
2. **Iterative Optimization (`iterative-optimization`)** — continuous parallel search, benchmarking, and multi-pillar improvement.

## Hard Human Boundaries (Never Violate)
- **NEVER merge pull requests.** Never run `gh pr merge`, never enable auto-merge, and never enforce merge policies. Merging into `main` / `BASE` is strictly a user-only action.
- **Vertical slicing is strictly opt-in.** Never split work into stacked PRs or propose PR stacks unless the user explicitly asks to slice vertically (or invokes `sd-03-vertical-slice`).

## Passive Engineering Hygiene (Always Active)
- **Root-cause only (Model 3):** Fix the actual cause of failures and flaky tests. Never add arbitrary retries, `sleep` waits, or unmeasured timeout bumps in production code or tests as band-aids.
- **Zero-suppression hygiene (Model 4):** Never silence type, lint, security, or test failures with `# noqa`, `# type: ignore`, `@ts-ignore`, `eslint-disable`, `// nolint`, or unconditional `.skip`. (Genuine environment guards such as `pytest.mark.skipif(not docker_available())` are fine.)
- **Prune as you go (Model 2):** Delete superseded, dead, or duplicate code paths in the same change instead of layering wrappers on top.
- **Behavioral tests & local verification (Models 5 & 6):** Ship negative/behavioral regression tests that exercise real boundaries (not tautological mocks). Run the repository's local CI lanes (e.g. `scripts/ci/lane.py` when present) before pushing.
- **Single-task PR ergonomics (Model 3, regular & Staged Delivery work):** Open single-task PRs as `--draft` while iterating, and keep the above-the-fold `## Summary` to ≤1,500 characters of plain-English behavior (*problem → root cause → fix → verified on merge with `main`*), placing long file inventories inside `<details>`. *(Note: `iterative-optimization` uses its own run branch `optimize/<stamp>` and structured multi-batch patch note.)*

## Choosing Between the Two Skill Sets

| When to use | Skill Set | Entry Point |
|---|---|---|
| One scoped ticket/change (Fix or Feature), security/auth/migration/concurrency work, or standalone adversarial PR review | **Staged Delivery** | `sd-00-orchestrate` (or any `sd-01`..`sd-06` stage directly) |
| Open-ended optimization, multi-pillar repo health sprints, incremental UI/feature batches, or rubric-judged non-code work | **Iterative Optimization** | `iterative-optimization` |

*Optional handoff:* After an `iterative-optimization` run lands improvements on `optimize/<stamp>`, you can run `sd-05-adversarial-review` and `sd-06-verify-on-main` on that branch before final human review and merge.

## Skill Set 1 — Staged Delivery (`sd-00` .. `sd-06`)

At the start of any non-trivial single-task implementation, state the classification in one line (the user may override in two words):

| Tier | Fix (Existing Behavior) | Feature (New Capability) |
|---|---|---|
| **T1 · Surgical** | Flaky test, typo/i18n, CVE bump, CI config, isolated single-path bug (≤200 LOC) | Tiny UI tweak, single config toggle, isolated helper (≤200 LOC) |
| **T2 · Standard** | Multi-file bugfix, API/UI state defect, runtime/connector fix | Normal feature, endpoint, connector behavior, UI flow |
| **T3 · High-Risk** | Security/auth/policy fix, data-erasure/retention bug, migration fix, cross-service regression | New auth/guard/permission surface, provenance rule, DB migration, sandbox change, or >500 LOC |
| **T4 · Frontier** | Systemic latency/throughput bottleneck, multi-client race, billing/budget drift | New fleet/scaling architecture, lease/slot/budget state machine, consensus/custody protocol |

Call `sd-00-orchestrate` to run the full staged-subagent pipeline automatically (currently configured to run all applicable stages across **T1–T4**, keeping tier labels for calibration), or invoke any stage directly:
- `sd-00-orchestrate` — End-to-end staged-subagent runner (`01` → `02` → Build → `04` → `05` → `06`)
- `sd-01-pre-flight` — Fix/Feature Pre-Flight Gate + explicit Non-Goals
- `sd-02-measure-and-prune` — Real before-benchmark + dead-code pruning audit
- `sd-03-vertical-slice` — **User-invoked ONLY:** Day-0 vertical PR stack planner
- `sd-04-formal-verify` — TLA+/TLC or Lean 4 invariant specification & proof
- `sd-05-adversarial-review` — Isolated worktree `Hunter → Skeptic → Mandatory Reproducer`
- `sd-06-verify-on-main` — Merge live `origin/main`, run local lanes, hygiene audit, ≤1,500c PR summary (never merges)

## Skill Set 2 — Iterative Optimization (`iterative-optimization`)
Call `iterative-optimization` for continuous, parallel, budget-controlled improvement across measurable metrics (`optimize`), incremental features/UI (`build`), or rubric-graded work (`judged`). Uses per-pillar metric designers and researchers, parallel isolated experimenters, and a single batch integrator on a dedicated run branch (`optimize/<stamp>`).
