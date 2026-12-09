---
name: sd-06-verify-on-main
description: >-
  Use as the last pass before handing a branch or PR to a human reviewer, alone
  or as Stage 6 of the Staged Delivery loop. Merges the current base branch
  (usually origin/main), runs local CI lanes and targeted behavioral tests,
  audits the diff for stray suppressions or band-aids, and drafts a short
  plain-English behavioral
  PR summary. NEVER merges the PR (user-only action).
---

# 06 · Verify on Main & Handoff (Never Merge)

This is the final verification and communication pass before handing a PR to a human reviewer or marking it ready.

NEVER merge the PR. Never run `gh pr merge` or enable auto-merge. Merging is strictly a user-only action.

Run these 5 checks in order in a fresh Verifier subagent when you can spawn one; if you are that subagent, or cannot spawn one, run them yourself.

## 1. Sync with the live base branch
- `<base>` is the PR's base branch, or the repository's default branch when there is no PR. Run `git fetch origin <base>` and verify that the branch contains latest `origin/<base>`. If it is behind, merge/rebase cleanly and resolve any conflicts without dropping upstream fixes.
- Catch cross-PR integration drift (removed kwargs, renamed endpoints, changed UI contracts) before CI or reviewers see it.

## 2. Local CI lanes & targeted verification
- Run the repo's local CI verification (for example `scripts/ci/lane.py`, or the affected unit, lint, typecheck and contract suites) on the merged state.
- Do not skip a lane unless a genuine unfixable environment blocker exists; name every skipped lane and its reason. If local tooling has a small fixable bug, note it clearly for the user.
- Record exact commands and pass counts (for example `unit-python: 148 passed`, `vitest: 3,709 passed`).

## 3. Diff hygiene audit (`git diff origin/<base>...HEAD`)
Scan added lines (`+`) and reject/flag:
- Band-aids: added `sleep()`, arbitrary retry loops, or unmeasured timeout bumps. A retry that is part of the design is not a band-aid.
- Unjustified suppressions: net-new `# noqa`, `# type: ignore`, `@ts-ignore`, `eslint-disable`, `// nolint`, or unconditional `.skip` (benign env guards like `skipif(not docker)` are fine).
- Leftover debug logs, unused helpers, or dead code paths that should have been deleted.

## 4. Draft the plain-English behavioral PR summary
Keep the top `## Summary` short enough to scan in about 30 seconds; long file lists and notes go inside `<details>`:

```markdown
## Summary
- **Problem / Need:** Plain-English user, operator or CI behavior before this change (cite triggering PR/issue if applicable).
- **Root Cause / Design:** Exact causal mechanism or bounded design decision (+ key Non-Goals).
- **Change:** What invariant now holds (and what dead paths were deleted).
- **Adversarial & Formal Check:** 1 line on Stage 4/5 results (e.g. `0 surviving findings after probing auth, pools, rollout on merge with <base> <sha>`).
- **Verified on `origin/<base>` (`<short-sha>`):** Exact local lanes & test counts run.

<details>
<summary>Changed files & detailed notes</summary>
...
</details>
```

## 5. Clean handoff (stop before merge)
- Update the draft PR description, or print the summary if no PR is open yet.
- Ask the user whether to mark ready (`gh pr ready`) if still draft—or leave ready for human review. Stop here. Never merge.
