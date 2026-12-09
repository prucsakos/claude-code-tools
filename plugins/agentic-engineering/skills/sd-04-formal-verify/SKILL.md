---
name: sd-04-formal-verify
description: >-
  Stage 4 of Staged Delivery. Decides whether a change touches a state machine,
  concurrency, lease or lock, retry cap, billing or budget, or security transition,
  and if so verifies the invariants with TLA+/TLC or Lean 4 and maps them to
  runtime tests.
---

# 04 · Formal Verification (TLA+/TLC, Lean 4)

Unit tests check only the interleavings someone wrote. A **Formal-Spec** subagent has the invariants model-checked or proved instead.

## 1. Applicability

Does the change add or modify:
- multi-actor concurrency, leases, locks, turn slots or retry caps → TLA+/TLC;
- billing, budget or quota arithmetic, or irreversible erasure or state-transition invariants → Lean 4 (or TLA+);
- security state transitions where one rare interleaving leaks data or fails open → TLA+/TLC?

**None of these** (CRUD route, UI layout, copy, linear single-request transform, I/O glue): write no spec. Return three lines:
1. `Formal spec: N/A (<why>)`
2. the 1–3 runtime invariants that must hold;
3. the committed behavioral tests that exercise them.

## 2. Spec and proof

1. State the safety invariants (e.g. *NeverTwoTurnsOnOneSlot*, *RetryCountNeverExceedsCap*, *BudgetNeverNegative*).
2. Write the minimal TLA+ module or Lean 4 file, in the repo's layout (`formal/`, `formal/lean/`) if it has one.
3. **Non-vacuity (TLA+):** also check reachability properties that must be violated (e.g. *NeverReaped*, *NeverReused*), so a deadlocked spec cannot pass vacuously.
4. Run TLC or `lake build` until every safety property passes and every reachability check shows non-vacuity.
5. Map each transition and invariant to its production `file:line` and a runtime integration test: a proof verifies the model, not Redis pools or config defaults.

## Deliverable

The three `N/A` lines, or the spec, the checker log summary and the mapping. If a counterexample exposes an implementation bug, return its minimal trace to the Builder before Stage 5.
