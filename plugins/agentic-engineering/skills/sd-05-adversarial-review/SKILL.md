---
name: sd-05-adversarial-review
description: >-
  Stage 5 of Staged Delivery, also usable standalone on any branch or PR. In an
  isolated git worktree merged with origin/main, parallel scoped Hunters raise
  claims, an independent Skeptic tries to disprove them, and a Reproducer must
  trigger each survivor with runnable code. Only reproduced findings are reported;
  each becomes a test.
---

# 05 · Adversarial Review (Hunter → Skeptic → Reproducer)

Hypotheses, falsification and executable proof come from separate subagents, so only reproduced P1/P2 bugs reach the report.

## Rules

- **Never merge** the PR or branch.
- Review the branch **merged with current `origin/main`** in an isolated worktree, never a stale diff.
- Report no claim that a run on the merged worktree did not reproduce.

## 1. Worktree

1. `git fetch origin main`.
2. Create a temporary worktree at the branch or PR head and merge `origin/main` into it; leave the user's working tree alone.
3. Capture `git diff origin/main...HEAD` and the touched files.
4. Remove the worktree when finished, whatever the outcome.

## 2. Hunters (parallel, read-only)

One narrow lens each, so attention does not dilute:
- **A · Security, auth, fail-open defaults:** authorization, role and scope checks, default config values, tenant and user isolation, secrets, injection, fail-open fallbacks.
- **B · Concurrency, resources, state:** blocking calls on shared Redis or DB pools, races, lock and lease lifecycle, unbounded retries or buffers, partial-failure cleanup.
- **C · Contracts, rollout, edge cases:** API and schema backward compatibility, data and accounts from before the deploy, error handling, edge inputs, interactions with recent `origin/main` changes.

A small T1 change in one area may use 2 hunters fitted to it. Each hunter returns only:

```text
- ID: H-<n>
- Severity: P1 | P2
- Location: <file:line>
- Broken Invariant: <1 sentence>
- Concrete Trigger Path: <exact calls or inputs>
```

## 3. Skeptic (one, fresh)

It gets only the claims and read access, and tries to disprove each: trace real callers, middleware, type constraints, schema validation and upstream guards. Each claim becomes `REJECTED (<the line that makes it unreachable>)` or `SURVIVED (<why it still looks triggerable>)`. Expect 70–80% rejected.

## 4. Reproducer

For every `SURVIVED` claim, in the worktree:
1. Write a minimal executable reproducer (pytest, vitest, go test or a script) on the real code path, without mocking the bug away.
2. Run it. If it fails as predicted: `CONFIRMED`, with the command and the failure output. If it passes: `UNPROVEN — DROPPED`.

## 5. Report and fix loop

1. Report `Hunters: N claims → Skeptic: M survived → Reproducer: K confirmed`, then only the `CONFIRMED` findings: `file:line`, broken invariant, reproducer command and output. With K = 0: `0 confirmed findings after probing <lenses> on merge with origin/main (<sha>)`.
2. On your own branch (in `sd-00-orchestrate` or a self-review): fix every confirmed root cause, commit each reproducer as a permanent regression test, and re-run it to green.
