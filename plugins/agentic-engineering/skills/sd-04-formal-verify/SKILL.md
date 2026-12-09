---
name: sd-04-formal-verify
description: >-
  Use when a change touches a state machine, concurrency, a lease or lock, a
  retry cap, billing/budget arithmetic or a security state transition, alone or
  as Stage 4 of the Staged Delivery loop. Verifies the invariants mechanically
  with TLA+/TLC or Lean 4 and maps them 1:1 to runtime tests, or returns a
  short N/A invariant check when no formal spec applies.
---

# 04 · Formal Verification (TLA+/TLC & Lean 4)

Unit tests check only the interleavings that someone thought to write. Here the human specifies the invariant, the agent drafts the spec/proof, and TLC / Lean is the oracle.

Do Step 1 yourself. When Step 2 applies, run it in a Formal-Spec subagent if you can spawn one; if you are that subagent, or cannot spawn one, run it yourself.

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
3. Mandatory reachability / non-vacuity check: for TLA+, also check reachability: write each state that must be reachable as a "never reached" property and confirm that TLC violates it, so that the spec cannot pass vacuously because of a deadlocked transition.
4. Run TLC or `lake build` until every safety property passes with zero violations and every reachability check proves non-vacuity.
5. 1:1 runtime mapping: produce a short table linking each formal transition/invariant to the exact production `file:line` and a runtime integration test. A formal proof verifies the model, not connection pools or config defaults.

## Deliverable
Return either the 3-line `N/A` invariant check, or the passing TLA+/Lean artifacts, the TLC/Lean log summary and the 1:1 code/test mapping. If a counterexample exposes a bug in the implementation, return the minimal counterexample trace to the Builder before Stage 5.
