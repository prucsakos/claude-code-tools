---
name: ae-05-adversarial-review
description: >-
  Stage 5 of the Agentic Engineering loop (Model 1). Can be invoked standalone
  on any branch/PR or orchestrated automatically. Runs a 3-stage adversarial
  subagent pipeline inside an isolated git worktree merged with origin/main:
  parallel Scoped Hunters -> Independent Skeptic -> Mandatory Runnable
  Reproducer. Zero unverified noise; every confirmed finding becomes a test.
---

# 05 · Adversarial Worktree Review (`Hunter → Skeptic → Reproducer`)

Standalone-callable and orchestrator-ready adversarial verification. Separates **hypothesis generation** from **falsification** and requires **executable proof** so false positives drop by ~80% while real P1/P2 bugs surface before merge.

## Hard Rules
- **NEVER merge** the PR or branch.
- **Always review the branch merged with current `origin/main`** inside an isolated git worktree (never review a stale diff in isolation).
- **Zero speculative findings in the final report:** If a claim cannot be reproduced by running code/tests on the merged worktree, **drop it**.

---

## Step 1 — Prepare Isolated Worktree Merged with `origin/main`
1. Fetch latest `origin/main` (`git fetch origin main`).
2. Create a temporary clean git worktree at the target branch/PR head and merge `origin/main` into it (without touching the user's primary working tree).
3. Capture the exact diff (`git diff origin/main...HEAD`) and touched files list.
4. Always remove the temporary worktree in a cleanup step when finished.

---

## Step 2 — Spawn Parallel Scoped Hunter Subagents (High Recall)
Launch **read-only Hunter subagents in parallel** against the isolated worktree. Each hunter gets a **narrow lens** so attention never dilutes:

- **Hunter A — Security, Auth & Fail-Open Defaults:** Check authorization/role/scope enforcement, default config values, tenant/user isolation, secret handling, injection, and fail-open fallback branches.
- **Hunter B — Concurrency, Resources & State:** Check shared connection pools (e.g., blocking calls on shared Redis/DB pools), race conditions, lock/lease lifecycle, unbounded retries/buffers, and partial-failure cleanup.
- **Hunter C — Contracts, Rollout & Edge Cases:** Check API/schema backwards compatibility, legacy data/accounts created before deploy, error handling, edge inputs, and interactions with recent `origin/main` changes.

*(On small T1 changes touching only one narrow area, you may run 2 hunters tailored to the changed subsystem instead of all 3.)*

Each Hunter outputs ONLY structured candidate claims:
```text
- ID: H-<n>
- Severity: P1 | P2
- Location: <file:line>
- Broken Invariant: <1 sentence>
- Concrete Trigger Path: <exact sequence of calls/inputs>
```

---

## Step 3 — Spawn 1 Fresh Independent Skeptic Subagent (Noise Filter)
Pass **only** the Hunters' candidate claims + read access to the worktree to a **brand-new Skeptic subagent** whose explicit mission is to **disprove every claim**:
- Trace actual callers, middleware, type constraints, schema validation, and upstream guards.
- Mark each claim `REJECTED (<exact line proving unreachable>)` or `SURVIVED (<why it still looks triggerable>)`.
- Expect ~70–80% of raw hunter claims to be rejected here.

---

## Step 4 — Spawn 1 Reproducer Subagent (Empirical Proof)
For **every `SURVIVED` claim**, dispatch a **Reproducer subagent** inside the isolated worktree:
1. Write a minimal executable reproducer (pytest, vitest, go test, or standalone script) that exercises the real code path — **no mocking away the bug**.
2. Run it against the merged worktree:
   - **If it fails as predicted (bug confirmed):** Record exact command + failure output. Mark `CONFIRMED`.
   - **If it passes (cannot trigger the bug):** Mark `UNPROVEN — DROPPED`.

---

## Step 5 — Final Report & Fix Loop
1. Clean up the temporary git worktree.
2. Output a crisp **Adversarial Review Summary**:
   - Counts: `Hunters: N claims → Skeptic: M survived → Reproducer: K confirmed (P1/P2)`.
   - List **only `CONFIRMED` findings** with `file:line`, broken invariant, and exact reproducer command/output.
   - If `K == 0`: state `"0 surviving confirmed findings after probing <lenses> on merge with origin/main (<sha>)."`
3. **When fixing your own branch (inside `ae-00-orchestrate` or self-review):**
   - Fix every confirmed P1/P2 root cause.
   - **Commit every confirmed reproducer as a permanent regression test** and re-run to confirm green.
