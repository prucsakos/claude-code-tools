---
name: sd-00-orchestrate
description: >-
  Use for one scoped fix or feature that should go through staged delivery end
  to end. Classifies the task as T1-T4 Fix or Feature, then runs the stages the
  change needs (sd-01-pre-flight -> sd-02-measure-and-prune -> Build ->
  sd-04-formal-verify -> sd-05-adversarial-review -> sd-06-verify-on-main), with
  subagents where an independent view matters.
  Vertical slicing (sd-03-vertical-slice) runs only if the user explicitly asks.
  NEVER merges PRs.
---

# 00 · Orchestrate — Staged Delivery Loop

You are the Coordinator of the Staged Delivery workflow. Classify the task, run the stages it needs, enforce the gates between them, and hand back a verified PR or branch ready for human review and merge.

## Non-Negotiable Rules
1. NEVER merge. Do not run `gh pr merge`, do not enable auto-merge, and do not discuss or enforce merge policies. Merging is strictly a user-only action.
2. Vertical slicing is opt-in only. Never invoke `sd-03-vertical-slice` or split work into stacked PRs unless the user explicitly asks to slice vertically.
3. Run the stages the change needs. Classify every task as `T1–T4 Fix` or `T1–T4 Feature` first; the tier sets depth, diff budget and review focus. Run a stage when its question is still open for this change, and skip it with a one-line reason when it is already answered. Each stage skill says when it applies (`sd-02`'s `N/A` line, `sd-04`'s Step 1 triage); make those short applicability checks yourself before you spawn anything for the stage.
4. Use a fresh subagent where an independent view or a clean context pays: the Builder, and every reviewer of the Builder's work (Formal-Spec when a spec applies, Hunters, Skeptic, Reproducer, Verifier), so that the author's assumptions cannot leak into the review. Do a short read-only pass yourself when it is small, such as the Pre-Flight reconnaissance of a narrow change. Use your runtime's subagent tool (for example `invoke_subagent`, `Agent` or parallel workers). If the current runtime has no subagent tool, execute each stage as an explicit separated pass with fresh file reads.
5. Passive hygiene applies everywhere: root-cause only (no band-aid retries or sleeps; a retry that is part of the design is fine), zero linter/type/test suppressions, prune dead code, negative behavioral tests, `--draft` PRs, local CI lanes, short behavioral PR summary.

## Step 0: Classify Task (Fix vs. Feature × Tier 1–4)

State one line at the top before launching Stage 1:
> **Classification:** `T<1|2|3|4> <Fix|Feature>` — *<1-sentence rationale>*. Planned stages: `<for example 01 → 02 → Build → 05 → 06>`; skipped: `<stage: why, or none>` (`sd-03-vertical-slice`: off unless requested).

| Tier | Fix (Existing Behavior) | Feature (New Capability) |
|---|---|---|
| T1 Surgical | Flaky test, typo/i18n, CVE bump, CI config, isolated single-path bug (≤200 LOC) | Tiny UI tweak, single config toggle, isolated helper (≤200 LOC) |
| T2 Standard | Multi-file bugfix, API/UI state defect, runtime/connector fix | Normal feature, endpoint, connector behavior, UI flow |
| T3 High-Risk | Security/auth/policy fix, erasure/retention bug, migration fix, cross-service regression | New auth/guard/permission surface, provenance rule, DB migration, sandbox change, or >500 LOC |
| T4 Frontier | Systemic latency/throughput bottleneck, multi-client race, billing/budget drift | New fleet/scaling architecture, lease/slot/budget state machine, consensus/custody protocol |

## Staged Subagent Execution Sequence

### Stage 1: Pre-Flight (`sd-01-pre-flight`)
- Read `../sd-01-pre-flight/SKILL.md` and run its pass with the task description and the `Fix|Feature` + Tier label: in a read-only Scout subagent when the reconnaissance is wide, yourself when it is small.
- Receive the Pre-Flight Gate + Explicit Non-Goals.
- Human checkpoint: Present the 4–6 line Pre-Flight summary to the user and wait for a quick confirmation, or proceed immediately if the user explicitly said "run unattended / don't pause". If Pre-Flight uncovers a fatal flaw (unplanned work, existing users broken with no migration plan, a guard that is trivially bypassed), stop and report before writing code.

### Stage 2: Measure & Prune (`sd-02-measure-and-prune`)
- Read `../sd-02-measure-and-prune/SKILL.md` and run its pass: in a Benchmark & Prune subagent when there is a measurement to take or a wide pruning audit, yourself otherwise.
- Output:
  1. A real before-measurement (`p50`/`p95`/wall/counts) if any performance, latency, CI runtime or throughput dimension exists, or an explicit `N/A — no perf dimension` if purely functional.
  2. A concrete list of dead/superseded code paths to delete during implementation.

### Stage 2b: Vertical Slice (`sd-03-vertical-slice`), opt-in only
- Skip silently unless the user explicitly requested vertical slicing / stacked PRs.
- If requested, read `../sd-03-vertical-slice/SKILL.md`, run the Architect subagent, confirm the stack plan with the user, and execute Stages 3–6 on Slice 1 first.

### Stage 3: Implementation (Builder Subagent)
- Spawn a fresh Builder subagent with a tight brief containing only:
  - Approved Pre-Flight Gate + Explicit Non-Goals
  - Deletable code paths from Stage 2 (+ before-benchmark baseline if any)
  - Tier & Fix/Feature classification
  - Hard constraints: root-cause only (no band-aid retries or sleeps; a retry that is part of the design is fine), zero suppressions (`noqa`/`type: ignore`/`eslint-disable`/`nolint`), negative behavioral tests covering denied/legacy/error paths, run local CI lanes (`scripts/ci/lane.py` if present), open/update PR as `--draft` only, NEVER merge.
- The Builder returns: changed files, tests added & run, local lane status, and draft PR URL (if pushed).

### Stage 4: Formal Verification (`sd-04-formal-verify`)
- Read `../sd-04-formal-verify/SKILL.md` and do its Step 1 triage yourself from the Builder's change list: does the change touch a state machine, concurrency/lease/lock protocol, retry cap, billing/budget accounting or security state transition?
  - If yes: spawn a Formal-Spec subagent. It drafts/updates a minimal TLA+/TLC spec (with reachability sanity checks) or Lean 4 spec, runs the checker until green, and returns a 1:1 runtime test mapping. If a counterexample is found, send it back to the Builder to fix before Stage 5.
  - If no: record the 3-line invariant check yourself: no formal proof is warranted, the runtime invariants that must hold, and the tests that exercise them.

### Stage 5: Adversarial Review (`sd-05-adversarial-review`)
- Read `../sd-05-adversarial-review/SKILL.md` and run the full Hunter → Independent Skeptic → Mandatory Runnable Reproducer pipeline in an isolated git worktree merged with the base branch. That skill decides how many Hunters and Reproducers the diff needs. Skip this stage only when the diff has no executable behavior to attack, such as a change to docs or comments alone.
- If any P1/P2 reproducers survive:
  - Dispatch the Builder subagent with the exact reproducer(s) to fix root causes and commit every reproducer as a permanent regression test.
  - Re-run the reproducer(s) to confirm they now pass.

### Stage 6: Verify on Main & Handoff (`sd-06-verify-on-main`)
- Read `../sd-06-verify-on-main/SKILL.md` and spawn a Verifier subagent.
- The Verifier merges the current base branch, runs local CI lanes & targeted suites, audits the full diff for stray suppressions or band-aids, and drafts a short plain-English behavioral PR summary.
- Stage 7 (Coordinator, Mandatory Run Report & Calibration Log): Before handing off, write a structured Orchestration Run Report detailing what actually happened in every stage and how each of the 6 thinking models contributed (see format below).
  - Persist the report without polluting `git status` or the PR diff: write it to the session artifact directory if available (for example `sd-run-report-<slug>.md`), OR to `<git-dir>/sd-reports/<YYYYMMDD-HHMM>-<slug>.md` (create the directory if needed). Never `git add` the report unless the user explicitly asks.
  - Surface the concise summary + file link in your final response.
- Hard stop: Hand off to the user for review & merge. Never merge.

## Mandatory Orchestration Run Report Format

Include this exact structure in the saved report (and present a concise version + file link in your final reply):

```markdown
# Staged Delivery Run Report — <Task / Ticket>

- **Date:** <YYYY-MM-DD HH:MM>
- **Classification:** `T<1|2|3|4> <Fix|Feature>` (user override: none / <override>)
- **Branch / PR:** `<branch>` / `<PR URL or local only>` (left unmerged — user-only action)
- **Diff Footprint:** `+<add> / -<del>` across `<N>` files (`<test LOC>` test, `<deleted dead LOC>` pruned)

## 1. Stage-by-Stage Execution Log (What Actually Happened)
| Stage | Skill | Subagents Spawned | Outcome | Concrete Receipts |
|---|---|---|---|---|
| 01 · Pre-Flight | `sd-01-pre-flight` | 0 (Coordinator) / 1 Scout | Passed / Blocked / Skipped (`<why>`) | Non-Goals set; legacy/bypass checks |
| 02 · Measure & Prune | `sd-02-measure-and-prune` | 0 (Coordinator) / 1 Bench/Prune | Bench / N/A + Prune / Skipped (`<why>`) | Baseline table or N/A; deleted `<symbols>` |
| 03 · Vertical Slice | `sd-03-vertical-slice` | 0 (opt-in) / 1 | Skipped / Sliced | Only if user explicitly asked |
| Build | (Passive `AGENTS.md`) | 1 Builder | Green / Failed | Files changed, negative tests added, `--draft` PR |
| 04 · Formal Verify | `sd-04-formal-verify` | 0 (Coordinator triage) / 1 Formal-Spec | Proved / N/A | TLC/Lean result or 3-line invariant check |
| 05 · Adversarial | `sd-05-adversarial-review` | N Hunters + 1 Skeptic + R Repro | `N → M → K` confirmed / Skipped (`<why>`) | Confirmed P1/P2 reproducers fixed & committed as tests |
| 06 · Verify on Main | `sd-06-verify-on-main` | 1 Verifier | Green / Red on `<sha>` | Local lanes passed, 0 new suppressions, short PR summary |

## 2. Model Contribution Breakdown (How Each Model Helped)
Rate each model's impact on this run (`High` / `Medium` / `Low` / `None`) with evidence:

- **Model 1 · Adversarial Worktree (`sd-05-adversarial-review`):** `<Impact>` — <What hunters probed, what skeptic dropped, exact confirmed bug(s) turned into tests — or "0 surviving bugs; verified resilience against X, Y, Z">.
- **Model 2 · Measurement & Pruning (`sd-02-measure-and-prune` + passive prune):** `<Impact>` — <Real benchmark insight (or N/A) + exact dead/superseded code deleted or reused>.
- **Model 3 · Root-Cause & Verify on Main (`sd-06-verify-on-main` + passive anti-band-aid):** `<Impact>` — <Causal fix vs band-aid avoided; any base-branch merge drift caught; PR summary length>.
- **Model 4 · Spec Non-Goals, Zero Suppressions & Formal (`sd-01` + `sd-04` + passive hygiene):** `<Impact>` — <Scope creep prevented by Non-Goals; suppressions count (must be 0 unjustified); TLA+/Lean proof or invariant check>.
- **Model 5 · Local CI Lanes & Vertical Ownership (passive lanes + opt-in `sd-03`):** `<Impact>` — <Local lanes run cleanly (0 lanes skipped), 1st-push readiness; whether opt-in slicing was requested>.
- **Model 6 · Pre-Flight Alignment & Behavioral Tests (`sd-01` + passive tests):** `<Impact>` — <Legacy/threat/priority risk checked upfront; negative behavioral tests added>.

## 3. Tier Calibration Note
- **Highest-value stage on this `T<n> <Fix|Feature>`:** `<stage & why>`
- **Lowest-value / candidate-to-skip stage for future `T<n> <Fix|Feature>` runs:** `<stage & why, or "keep all">`
```
