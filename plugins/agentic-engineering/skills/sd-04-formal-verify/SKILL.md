---
name: sd-04-formal-verify
description: >-
  Stage 4 of the Staged Delivery loop (Model 4). Evaluates state-machine,
  concurrency, lease/lock, retry-cap, billing/budget, or security-transition
  invariants and verifies them mechanically with TLA+/TLC or Lean 4 when
  applicable, mapping proven invariants 1:1 back to runtime tests.
---

# 04 · Formal Verification (TLA+/TLC & Lean 4)

Unit tests check only the interleavings that someone thought to write. Here the human specifies the invariant, the agent drafts the spec/proof, and TLC / Lean is the oracle.

Run this 2-step pass in a Formal-Spec subagent when you can spawn one; if you are that subagent, or cannot spawn one, run it yourself.

## Step 1: applicability triage (honest check)
Determine whether the change introduces or modifies any of these:
- Multi-actor concurrency, leases, locks, turn slots or retry caps: use TLA+ / TLC model checking.
- Financial/billing/budget arithmetic, quota accounting, or irreversible erasure/state-transition invariants: use a Lean 4 proof (or TLA+).
- Security state transitions where one rare interleaving leaks data or fails open: use TLA+ / TLC.

If NONE of them applies (for example CRUD route, UI layout, copy/i18n, linear single-request transform, I/O glue), do not force artificial formal specs. Return a 3-line Invariant Check:
1. `Formal spec: N/A (<why — no concurrent state machine or arithmetic invariant>)`
2. List the 1–3 key runtime invariants that must hold.
3. Confirm which committed behavioral tests exercise them.

## Step 2: spec, sanity-check & prove (when applicable)
1. State the safety invariants explicitly (for example NeverTwoTurnsOnOneSlot, RetryCountNeverExceedsCap, BudgetNeverNegative).
2. Write the minimal TLA+ module or Lean 4 file, following the existing repo layout such as `formal/lean/` or `formal/` if present.
3. Mandatory reachability / non-vacuity check: for TLA+, also verify reachability properties (for example NeverReaped and NeverReused MUST be violated), so that the spec cannot pass vacuously because of a deadlocked transition.
4. Run TLC or `lake build` until every safety property passes with zero violations and every reachability check proves non-vacuity.
5. 1:1 runtime mapping: produce a short table linking each formal transition/invariant to the exact production `file:line` and a runtime integration test. A formal proof verifies the model, not Redis pools or config defaults.

## Deliverable
Return either the 3-line `N/A` invariant check, or the passing TLA+/Lean artifacts, the TLC/Lean log summary and the 1:1 code/test mapping. If a counterexample exposes a bug in the implementation, return the minimal counterexample trace to the Builder before Stage 5.
