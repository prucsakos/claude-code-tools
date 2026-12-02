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
- **Stage 7 (Coordinator — Mandatory Run Report & Calibration Log):** Before handing off, write a structured **Orchestration Run Report** detailing what actually happened in every stage and how each of the 6 thinking models contributed (see format below).
  - **Persist the report** without polluting `git status` or the PR diff: write it to the session artifact directory if available (e.g., `ae-run-report-<slug>.md`), OR to `<git-dir>/ae-reports/<YYYYMMDD-HHMM>-<slug>.md` (create the directory if needed). Never `git add` the report unless the user explicitly asks.
  - **Surface the concise summary + file link** in your final response.
- **Hard stop:** Hand off to the user for review & merge. **Never merge.**

---

## Mandatory Orchestration Run Report Format

Include this exact structure in the saved report (and present a concise version + file link in your final reply):

```markdown
# Agentic Engineering Run Report — <Task / Ticket>

- **Date:** <YYYY-MM-DD HH:MM>
- **Classification:** `T<1|2|3|4> <Fix|Feature>` (user override: none / <override>)
- **Branch / PR:** `<branch>` / `<PR URL or local only>` (left unmerged — user-only action)
- **Diff Footprint:** `+<add> / -<del>` across `<N>` files (`<test LOC>` test, `<deleted dead LOC>` pruned)

## 1. Stage-by-Stage Execution Log (What Actually Happened)
| Stage | Skill | Subagents Spawned | Outcome | Concrete Receipts |
|---|---|---|---|---|
| 01 · Pre-Flight | `ae-01-pre-flight` | 1 Scout | Passed / Blocked | Non-Goals set; legacy/bypass checks |
| 02 · Measure & Prune | `ae-02-measure-and-prune` | 1 Bench/Prune | Bench / N/A + Prune | Baseline table or N/A; deleted `<symbols>` |
| 03 · Vertical Slice | `ae-03-vertical-slice` | 0 *(opt-in)* / 1 | Skipped / Sliced | Only if user explicitly asked |
| Build | *(Passive `AGENTS.md`)* | 1 Builder | Green | Files changed, negative tests added, `--draft` PR |
| 04 · Formal Verify | `ae-04-formal-verify` | 1 Formal-Spec | Proved / N/A | TLC/Lean result or 3-line invariant check |
| 05 · Adversarial | `ae-05-adversarial-review` | N Hunters + 1 Skeptic + 1 Repro | `N → M → K` confirmed | Confirmed P1/P2 reproducers fixed & committed as tests |
| 06 · Verify on Main | `ae-06-verify-on-main` | 1 Verifier | Green on `<sha>` | Local lanes passed, 0 new suppressions, ≤1,500c PR summary |

## 2. Model Contribution Breakdown (How Each Model Helped)
Rate each model's concrete impact on THIS run (`High` / `Medium` / `Low` / `None`) with evidence:

- **Model 1 · Adversarial Worktree (`ae-05-adversarial-review`):** `<Impact>` — *<What hunters probed, what skeptic dropped, exact confirmed bug(s) caught & turned into tests — or "0 surviving bugs; verified resilience against X, Y, Z">.*
- **Model 2 · Measurement & Pruning (`ae-02-measure-and-prune` + passive prune):** `<Impact>` — *<Real benchmark insight (or N/A) + exact dead/superseded code deleted or reused>.*
- **Model 3 · Root-Cause & Verify on Main (`ae-06-verify-on-main` + passive anti-band-aid):** `<Impact>` — *<Causal fix vs band-aid avoided; any `origin/main` merge drift caught; PR summary length>.*
- **Model 4 · Spec Non-Goals, Zero Suppressions & Formal (`ae-01` + `ae-04` + passive hygiene):** `<Impact>` — *<Scope creep prevented by Non-Goals; suppressions count (must be 0 unjustified); TLA+/Lean proof or invariant check>.*
- **Model 5 · Local CI Lanes & Vertical Ownership (passive lanes + opt-in `ae-03`):** `<Impact>` — *<Local lanes run cleanly (0 `Lanes-Skipped`), 1st-push readiness; whether opt-in slicing was requested>.*
- **Model 6 · Pre-Flight Alignment & Behavioral Tests (`ae-01` + passive tests):** `<Impact>` — *<Legacy/threat/priority risk checked upfront; negative behavioral tests added>.*

## 3. Tier Calibration Note
- **Highest-value stage on this `T<n> <Fix|Feature>`:** `<stage & why>`
- **Lowest-value / candidate-to-skip stage for future `T<n> <Fix|Feature>` runs:** `<stage & why, or "keep all">`
```
