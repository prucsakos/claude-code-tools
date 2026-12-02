---
name: ae-04-formal-verify
description: >-
  Stage 4 of the Agentic Engineering loop (Model 4). Evaluates state-machine,
  concurrency, lease/lock, retry-cap, billing/budget, or security-transition
  invariants and verifies them mechanically with TLA+/TLC or Lean 4 when
  applicable, mapping proven invariants 1:1 back to runtime tests.
---

# 04 · Formal Verification (TLA+/TLC & Lean 4)

Unit tests only check interleavings someone thought to write. Coding agents make formal verification cheap: the human specifies the invariant, the agent drafts the spec/proof, and TLC / Lean provides a **100% hallucination-proof oracle**.

## Execution (Formal-Spec Subagent)
Spawn a **Formal-Spec subagent** to run this 2-step decision & proof pass:

### Step 1 — Applicability Triage (Honest Check)
Determine whether the change introduces or modifies:
- Multi-actor concurrency, leases, locks, turn slots, or retry caps → **Use TLA+ / TLC model checking**
- Financial/billing/budget arithmetic, quota accounting, or irreversible erasure/state-transition invariants → **Use Lean 4 proof (or TLA+)**
- Security state transitions where one rare interleaving leaks data or fails open → **Use TLA+ / TLC**

**If NONE of the above apply** (e.g., CRUD route, UI layout, copy/i18n, linear single-request transform, I/O glue):
- Do **not** force artificial formal specs.
- Return a concise **Invariant Check (3 lines)**:
  1. `Formal spec: N/A (<why — no concurrent state machine or arithmetic invariant>)`
  2. List the 1–3 key runtime invariants that must hold.
  3. Confirm which committed behavioral tests exercise them.

### Step 2 — Spec, Sanity-Check & Prove (When Applicable)
1. **State the safety invariants explicitly** (e.g., *NeverTwoTurnsOnOneSlot*, *RetryCountNeverExceedsCap*, *BudgetNeverNegative*).
2. **Write the minimal TLA+ module or Lean 4 file** (following existing repo layout such as `formal/lean/` or `formal/` if present).
3. **Mandatory Reachability / Non-Vacuity Check:** For TLA+, also verify reachability properties (e.g., *NeverReaped*, *NeverReused* MUST be violated) so the spec cannot pass vacuously due to a deadlocked transition!
4. **Run TLC or `lake build`** until every safety property passes with zero violations and every reachability check proves non-vacuity.
5. **1:1 Runtime Mapping:** Produce a short mapping table linking each formal transition/invariant to the exact production `file:line` and a runtime integration test (remember: a formal proof verifies the *model*, not Redis pools or config defaults).

## Deliverable
- Either the 3-line `N/A` invariant check, **or** the passing TLA+/Lean artifacts + TLC/Lean log summary + 1:1 code/test mapping. If a counterexample exposes a bug in the implementation, return the minimal counterexample trace to the Builder before Stage 5.
