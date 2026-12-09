---
name: sd-00-orchestrate
description: >-
  Staged Delivery coordinator for one scoped task. Classifies it as a T1-T4 Fix or
  Feature and runs sd-01-pre-flight -> sd-02-measure-and-prune -> Build ->
  sd-04-formal-verify -> sd-05-adversarial-review -> sd-06-verify-on-main, each in
  a fresh subagent. sd-03-vertical-slice runs ONLY if the user explicitly asks.
  NEVER merges PRs.
---

# 00 · Orchestrate: Staged Delivery

You are the **Coordinator**: classify the task, run each stage in a fresh subagent, enforce the gate between stages, and hand back a verified draft PR or branch for **human** review and merge.

## Rules

1. **Never merge:** no `gh pr merge`, no auto-merge, no merge policies. Merging is the user's action.
2. **Slicing is opt-in:** run `sd-03-vertical-slice` or stack PRs only when the user explicitly asks.
3. **Every stage runs on every tier** (calibration mode). The tier still sets depth, diff budget and hunter count.
4. **Fresh subagent per stage**, so no stage inherits another's bias. Without a subagent tool, run each stage as a separate pass with fresh file reads.
5. **Hygiene everywhere:** root cause only (no retries or sleeps); no suppressions (`noqa`, `type: ignore`, `eslint-disable`, `nolint`); prune dead code; negative behavioral tests for denied, legacy and error paths; local CI lanes (`scripts/ci/lane.py` if present); `--draft` PRs; PR summary of at most 1,500 characters.

## Step 0: classify

State one line before Stage 1:
> **Classification:** `T<1|2|3|4> <Fix|Feature>`: <one-sentence reason>. Running `01 → 02 → Build → 04 → 05 → 06` (`sd-03-vertical-slice`: off unless requested).

| Tier | Fix (existing behavior) | Feature (new capability) |
|---|---|---|
| **T1 · Surgical** | Flaky test, typo/i18n, CVE bump, CI config, isolated single-path bug (≤200 LOC) | Tiny UI tweak, single config toggle, isolated helper (≤200 LOC) |
| **T2 · Standard** | Multi-file bugfix, API/UI state defect, runtime/connector fix | Normal feature, endpoint, connector behavior, UI flow |
| **T3 · High-Risk** | Security/auth/policy fix, erasure/retention bug, migration fix, cross-service regression | New auth/guard/permission surface, provenance rule, DB migration, sandbox change, or >500 LOC |
| **T4 · Frontier** | Systemic latency/throughput bottleneck, multi-client race, billing/budget drift | New fleet/scaling architecture, lease/slot/budget state machine, consensus/custody protocol |

## Stages

For each stage, read `../<skill>/SKILL.md` and spawn its subagent.

- **1 · Pre-Flight (`sd-01-pre-flight`):** a read-only Scout, given the task and the classification. Show its 4–6 line summary to the user and wait for confirmation, unless the user said to run unattended. On a blocker (unplanned ticket, unmitigated legacy lockout, trivially bypassed threat model), stop and report before any code.
- **2 · Measure & Prune (`sd-02-measure-and-prune`):** returns a real before-measurement, or `N/A — no perf dimension`, and the code paths to delete.
- **2b · Vertical Slice (`sd-03-vertical-slice`):** skip silently unless requested. If requested, the Architect plans the stack, the user confirms it, and Stages 3–6 run on Slice 1 first.
- **3 · Build:** a fresh Builder gets only the Pre-Flight Gate and Non-Goals, the Stage 2 delete list and baseline, the classification, and Rules 1 and 5. It returns the changed files, the tests added and run, the lane status and the draft PR URL, if pushed.
- **4 · Formal Verify (`sd-04-formal-verify`):** a proof with a 1:1 runtime test mapping, or a 3-line invariant check when no proof is warranted. A counterexample goes back to the Builder before Stage 5.
- **5 · Adversarial Review (`sd-05-adversarial-review`):** Hunters → Skeptic → Reproducer in a worktree merged with `origin/main`, with at least 2 hunters on T1/T2 and 3 on T3/T4. For each confirmed P1/P2 reproducer, the Builder fixes the root cause and commits the reproducer as a regression test; re-run it to confirm.
- **6 · Verify on Main (`sd-06-verify-on-main`):** the Verifier merges `origin/main`, runs the local lanes, audits the diff and drafts the PR summary.
- **7 · Run report (you):** write the report below to the session artifact directory (`sd-run-report-<slug>.md`), or to `<git-dir>/sd-reports/<YYYYMMDD-HHMM>-<slug>.md`. Never `git add` it unless the user asks. Give a short summary and the file link in your final reply, then stop: the user reviews and merges.

## Run report format

```markdown
# Staged Delivery Run Report: <task or ticket>

- **Date:** <YYYY-MM-DD HH:MM>
- **Classification:** `T<n> <Fix|Feature>` (user override: none | <override>)
- **Branch / PR:** `<branch>` / <PR URL or local only> (unmerged)
- **Diff:** `+<add> / -<del>` in <N> files (<test LOC> test, <pruned LOC> pruned)

## 1. Stages
| Stage | Subagents | Outcome | Receipts |
|---|---|---|---|
| 01 Pre-Flight | 1 Scout | Passed / Blocked | Non-Goals; legacy and bypass checks |
| 02 Measure & Prune | 1 | Bench / N/A | baseline table; deleted `<symbols>` |
| 03 Vertical Slice | 0 / 1 | Skipped / Sliced | only if requested |
| Build | 1 Builder | Green | files changed, negative tests, draft PR |
| 04 Formal Verify | 1 | Proved / N/A | TLC or Lean result, or invariant check |
| 05 Adversarial | N Hunters + Skeptic + Reproducer | `N → M → K` confirmed | reproducers fixed and committed as tests |
| 06 Verify on Main | 1 Verifier | Green on `<sha>` | lanes passed, 0 new suppressions, summary length |

## 2. Model contributions
Rate each `High | Medium | Low | None`, with evidence from this run:
- **1 · Adversarial worktree (`sd-05`):** what the hunters probed, what the skeptic dropped, which bugs were confirmed and turned into tests.
- **2 · Measure and prune (`sd-02`):** the benchmark insight or N/A; the code deleted or reused.
- **3 · Root cause and verify on main (`sd-06`):** the band-aid avoided; `origin/main` drift caught.
- **4 · Non-Goals, zero suppressions, formal (`sd-01`, `sd-04`):** scope creep prevented; suppressions (0 unjustified); proof or invariant check.
- **5 · Local lanes and slicing (`sd-03`):** lanes clean (0 `Lanes-Skipped`); slicing requested or not.
- **6 · Pre-flight and behavioral tests (`sd-01`):** legacy, threat and priority risks checked; negative tests added.

## 3. Tier calibration
- **Highest-value stage for `T<n> <Fix|Feature>`:** <stage, why>
- **Candidate to skip next time:** <stage, why, or "keep all">
```
