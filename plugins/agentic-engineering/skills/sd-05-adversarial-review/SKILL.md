---
name: sd-05-adversarial-review
description: >-
  Use to review a branch or PR for real P1/P2 bugs before it is merged, alone
  or as Stage 5 of the Staged Delivery loop. Runs an adversarial subagent
  pipeline inside an isolated git worktree merged with the base branch:
  parallel scoped Hunters -> independent Skeptic -> runnable Reproducer.
  Zero unverified noise; every confirmed finding becomes a test.
---

# 05 · Adversarial Worktree Review (`Hunter → Skeptic → Reproducer`)

This review separates hypothesis generation from falsification and requires executable proof, so that false positives drop while real P1/P2 bugs surface before merge.

## Hard rules
- NEVER merge the PR or branch.
- Always review the branch merged with the current base branch inside an isolated git worktree. Never review a stale diff in isolation.
- Zero speculative findings in the final report: if a claim cannot be reproduced by running code/tests on the merged worktree, drop it.

## Step 1: prepare the isolated worktree merged with the base branch
1. Fetch the base branch `<base>`: the PR's base, or the repository's default branch when there is no PR (`git fetch origin <base>`).
2. Create a temporary clean git worktree at the target branch/PR head and merge `origin/<base>` into it, without touching the user's primary working tree.
3. Capture the exact diff (`git diff origin/<base>...HEAD`) and the list of touched files.
4. Always remove the temporary worktree in a cleanup step when finished.

## Step 2: spawn parallel scoped Hunter subagents (high recall)
Launch one read-only Hunter subagent per risk area the diff touches, in parallel against the isolated worktree. Each hunter gets a narrow lens, so that attention never dilutes. The usual lenses:
- Hunter A (Security, Auth & Fail-Open Defaults): check authorization/role/scope enforcement, default config values, tenant/user isolation, secret handling, injection and fail-open fallback branches.
- Hunter B (Concurrency, Resources & State): check shared connection pools (for example blocking calls on shared Redis/DB pools), race conditions, lock/lease lifecycle, unbounded retries/buffers and partial-failure cleanup.
- Hunter C (Contracts, Rollout & Edge Cases): check API/schema backwards compatibility, legacy data/accounts created before deploy, error handling, edge inputs and interactions with recent base-branch changes.

Fit the lenses to the diff. Drop a lens the diff cannot affect (a change with no shared state needs no Hunter B). Add or split a lens when the diff has a risk area these do not cover, or when one lens would be too wide to read closely.

Each Hunter outputs only structured candidate claims:
```text
- ID: H-<n>
- Severity: P1 | P2
- Location: <file:line>
- Broken Invariant: <1 sentence>
- Concrete Trigger Path: <exact sequence of calls/inputs>
```

## Step 3: spawn 1 fresh independent Skeptic subagent (noise filter)
Pass only the Hunters' candidate claims and read access to the worktree to a brand-new Skeptic subagent whose mission is to disprove every claim:
- Trace actual callers, middleware, type constraints, schema validation and upstream guards.
- Mark each claim `REJECTED (<exact line proving unreachable>)` or `SURVIVED (<why it still looks triggerable>)`.

## Step 4: reproduce every surviving claim (empirical proof)
Give the `SURVIVED` claims to a Reproducer subagent inside the isolated worktree: one Reproducer when the claims are few or share their setup, one per claim when they are independent and can run in parallel. For each claim:
1. Write a minimal executable reproducer (pytest, vitest, go test or standalone script) that exercises the real code path, with no mocking away the bug.
2. Run it against the merged worktree:
   - If it fails as predicted (bug confirmed): record the exact command and failure output, and mark it `CONFIRMED`.
   - If it passes (cannot trigger the bug): mark it `UNPROVEN — DROPPED`.

## Step 5: final report & fix loop
1. Clean up the temporary git worktree.
2. Output an Adversarial Review Summary:
   - Counts: `Hunters: N claims → Skeptic: M survived → Reproducer: K confirmed (P1/P2)`.
   - List only `CONFIRMED` findings, with `file:line`, broken invariant, and exact reproducer command/output.
   - If `K == 0`: state `"0 surviving confirmed findings after probing <lenses> on merge with origin/<base> (<sha>)."`
3. When fixing your own branch (inside `sd-00-orchestrate` or self-review):
   - Fix every confirmed P1/P2 root cause.
   - Commit every confirmed reproducer as a permanent regression test and re-run to confirm green.
