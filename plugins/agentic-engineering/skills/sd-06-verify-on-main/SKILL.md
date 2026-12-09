---
name: sd-06-verify-on-main
description: >-
  Stage 6 of Staged Delivery. Merges current origin/main, runs local CI lanes and
  targeted tests, audits the diff for suppressions and band-aids, and drafts a
  PR summary of at most 1,500 characters. Never merges the PR.
---

# 06 · Verify on Main and Handoff

The last pass before a human reviews the PR. **Never merge**: no `gh pr merge`, no auto-merge.

A fresh **Verifier** subagent runs these in order:

1. **Sync:** `git fetch origin main`. If the branch is behind, merge or rebase and resolve conflicts without dropping upstream fixes. This catches cross-PR drift (removed kwargs, renamed endpoints, changed UI contracts) before CI or reviewers do.
2. **Local lanes:** run the repo's local CI (`scripts/ci/lane.py`, or the affected unit, lint, typecheck and contract suites) on the merged state. Record the commands and pass counts (`unit-python: 148 passed`). Add `Lanes-Skipped` only for an unfixable environment blocker; note a small fixable tooling bug for the user.
3. **Diff hygiene:** in the added lines of `git diff origin/main...HEAD`, flag:
   - band-aids: `sleep()`, arbitrary retry loops, unmeasured timeout bumps;
   - new suppressions: `# noqa`, `# type: ignore`, `@ts-ignore`, `eslint-disable`, `// nolint`, unconditional `.skip` (environment guards such as `skipif(not docker)` are fine);
   - debug logs, unused helpers and dead code.
4. **PR summary:** at most 1,500 characters above the fold, readable in 30 seconds:

```markdown
## Summary
- **Problem / Need:** the behavior before this change, in plain English (cite the triggering PR or issue).
- **Root Cause / Design:** the causal mechanism or bounded design decision, with the key Non-Goals.
- **Change:** the invariant that now holds, and the dead paths deleted.
- **Adversarial & Formal Check:** one line on Stages 4 and 5 (e.g. `0 surviving findings after probing auth, pools, rollout on merge with main <sha>`).
- **Verified on `origin/main` (`<short-sha>`):** the local lanes and test counts run.

<details>
<summary>Changed files and notes</summary>
...
</details>
```

5. **Handoff:** update the draft PR description, or print the summary if no PR exists. Ask the user whether to mark it ready (`gh pr ready`). Then stop; never merge.
