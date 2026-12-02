---
name: ae-00-orchestrate
description: >-
  Master staged-subagent engineering orchestrator. Classifies a task as T1-T4
  Fix vs. Feature and automatically executes the ordered engineering loop
  (ae-01-pre-flight -> ae-02-measure-and-prune -> Build -> ae-04-formal-verify ->
  ae-05-adversarial-review -> ae-06-verify-on-main) via fresh role-scoped subagents.
  Vertical slicing (ae-03-vertical-slice) runs ONLY if the user explicitly asks.
  NEVER merges PRs.
---

# 00 · Orchestrate — Staged Subagent Engineering Loop

You are the **Coordinator** running a disciplined, staged-subagent engineering workflow. Your job is to classify the task, dispatch fresh role-specialized subagents stage by stage, enforce gates between stages, and hand back a verified PR or branch ready for **human** review and merge.

## Non-Negotiable Rules
1. **NEVER merge.** Do not run `gh pr merge`, do not enable auto-merge, and do not discuss or enforce merge policies. Merging is strictly a user-only action.
2. **Vertical slicing is opt-in ONLY.** Never invoke `ae-03-vertical-slice` or split work into stacked PRs unless the user explicitly asks to slice vertically.
3. **Run all stages across all tiers (calibration mode).**
   - `run_all_stages_on_all_tiers: true`
   - Still classify every task as `T1–T4 Fix` or `T1–T4 Feature` so depth, diff budgets, and hunter focus stay calibrated. (Later, this flag can be toggled to skip heavy stages on T1/T2.)
4. **Fresh subagents per stage.** Isolate exploration, building, formal checking, adversarial hunting, skepticism, reproduction, and final verification so confirmation bias cannot leak across stages. *(Use your runtime's subagent tool — e.g. `invoke_subagent`, `Agent`, or parallel workers. If the current runtime has no subagent tool, execute each stage as an explicit separated pass with fresh file reads.)*
5. **Passive hygiene applies everywhere:** Root-cause only (no retries/sleeps), zero linter/type/test suppressions, prune dead code, negative behavioral tests, `--draft` PRs, local CI lanes, ≤1,500-char behavioral PR summary.

---

## Step 0: Classify Task (Fix vs. Feature × Tier 1–4)

State one crisp line at the top before launching Stage 1:
> **Classification:** `T<1|2|3|4> <Fix|Feature>` — *<1-sentence rationale>*. Running stages `01 → 02 → Build → 04 → 05 → 06` (`ae-03-vertical-slice`: off unless requested).

| Tier | Fix (Existing Behavior) | Feature (New Capability) |
|---|---|---|
| **T1 · Surgical** | Flaky test, typo/i18n, CVE bump, CI config, isolated single-path bug (≤200 LOC) | Tiny UI tweak, single config toggle, isolated helper (≤200 LOC) |
| **T2 · Standard** | Multi-file bugfix, API/UI state defect, runtime/connector fix | Normal feature, endpoint, connector behavior, UI flow |
| **T3 · High-Risk** | Security/auth/policy fix, erasure/retention bug, migration fix, cross-service regression | New auth/guard/permission surface, provenance rule, DB migration, sandbox change, or >500 LOC |
| **T4 · Frontier** | Systemic latency/throughput bottleneck, multi-client race, billing/budget drift | New fleet/scaling architecture, lease/slot/budget state machine, consensus/custody protocol |

---

## Staged Subagent Execution Sequence

### Stage 1 — Pre-Flight (`ae-01-pre-flight`)
- Read `../ae-01-pre-flight/SKILL.md` and spawn a **read-only Scout subagent** with the task description and `Fix|Feature` + Tier label.
- Receive the crisp Pre-Flight Gate + Explicit Non-Goals.
- **Human checkpoint:** Present the 4–6 line Pre-Flight summary to the user. Wait for a quick confirmation (or proceed immediately if the user explicitly said *"run unattended / don't pause"*). If Pre-Flight uncovers a fatal flaw (unplanned ticket, unmitigated legacy lockout, trivially bypassed threat model), **stop and report before writing code**.

### Stage 2 — Measure & Prune (`ae-02-measure-and-prune`)
- Read `../ae-02-measure-and-prune/SKILL.md` and spawn a **Benchmark & Prune subagent**.
- Output:
  1. Real before-measurement (`p50`/`p95`/wall/counts) if any performance, latency, CI runtime, or throughput dimension exists (or explicit `N/A — no perf dimension` if purely functional).
  2. Concrete list of dead/superseded code paths to delete during implementation.

### Stage 2b — Vertical Slice (`ae-03-vertical-slice`) — *OPT-IN ONLY*
- **Skip silently** unless the user explicitly requested vertical slicing / stacked PRs.
- If requested, read `../ae-03-vertical-slice/SKILL.md`, run the **Architect subagent**, confirm the stack plan with the user, and execute Stages 3–6 on Slice 1 first.

### Stage 3 — Implementation (Builder Subagent)
- Spawn a fresh **Builder subagent** with a tight brief containing ONLY:
  - Approved Pre-Flight Gate + Explicit Non-Goals
  - Deletable code paths from Stage 2 (+ before-benchmark baseline if any)
  - Tier & Fix/Feature classification
  - Hard constraints: root-cause only (no retries/sleeps), zero suppressions (`noqa`/`type: ignore`/`eslint-disable`/`nolint`), negative behavioral tests covering denied/legacy/error paths, run local CI lanes (`scripts/ci/lane.py` if present), open/update PR as `--draft` only, **NEVER merge**.
- Builder returns: changed files, tests added & run, local lane status, and draft PR URL (if pushed).

### Stage 4 — Formal Verification (`ae-04-formal-verify`)
- Read `../ae-04-formal-verify/SKILL.md` and spawn a **Formal-Spec subagent**.
- Subagent determines whether the change touches a state machine, concurrency/lease/lock protocol, retry cap, billing/budget accounting, or security state transition:
  - **If yes:** Drafts/updates minimal TLA+/TLC (with reachability sanity checks) or Lean 4 spec, runs the checker until green, and returns a 1:1 runtime test mapping. If a counterexample is found, send back to Builder to fix before Stage 5.
  - **If no:** Returns a concise 2–3 line invariant check confirming no formal state-machine proof is warranted and listing the concrete runtime invariants verified by tests.

### Stage 5 — Adversarial Review (`ae-05-adversarial-review`)
- Read `../ae-05-adversarial-review/SKILL.md` and run the full **Hunter → Independent Skeptic → Mandatory Runnable Reproducer** pipeline in an isolated git worktree merged with `origin/main` (scaling hunter count/depth to the tier, minimum 2 scoped hunters on T1/T2 and 3+ on T3/T4).
- **If any P1/P2 reproducers survive:**
  - Dispatch the **Builder subagent** with the exact reproducer(s) to fix root causes and commit every reproducer as a permanent regression test.
  - Re-run the reproducer(s) to confirm they now pass.

### Stage 6 — Verify on Main & Handoff (`ae-06-verify-on-main`)
- Read `../ae-06-verify-on-main/SKILL.md` and spawn a **Verifier subagent**.
- Verifier merges current `origin/main`, runs local CI lanes & targeted suites, audits the full diff for stray suppressions or band-aids, and drafts a crisp ≤1,500-char plain-English behavioral PR summary.
- **Hard stop:** Report the final Stage Ledger (tier, Pre-Flight, deletions/benchmarks, formal result, adversarial findings fixed, verification on `main`, and PR link) and hand off to the user. **Never merge.**

---

## Final Coordinator Output Format
Keep your handoff concise and scannable:
1. **Tier & Type:** `T<n> <Fix|Feature>`
2. **Stage Ledger:** 1 line per stage (`01` Pre-Flight, `02` Measure/Prune, `03` Slice [skipped/used], Build, `04` Formal, `05` Adversarial [N hunters → M skeptic survivors → K confirmed reproducers fixed], `06` Verify on `main`).
3. **Ready for Human Review:** Link to draft/ready PR and any open decisions. *(Explicitly left unmerged for the user.)*
