---
name: ae-06-verify-on-main
description: >-
  Stage 6 of the Agentic Engineering loop (Model 3). Merges current origin/main,
  runs local CI lanes and targeted behavioral tests, audits the diff for stray
  suppressions or band-aids, and drafts a <=1,500-char plain-English behavioral
  PR summary. NEVER merges the PR (user-only action).
---

# 06 · Verify on Main & Handoff (Never Merge)

Final verification and communication pass before handing a PR to a human reviewer or marking it ready.

## Hard Rule
- **NEVER merge the PR.** Never run `gh pr merge` or enable auto-merge. Merging is strictly a user-only action.

## Execution (Verifier Subagent)
Spawn a fresh **Verifier subagent** to execute these 5 checks in order:

### 1. Sync with Live `origin/main`
- Run `git fetch origin main` and verify the branch contains latest `origin/main` (merge/rebase cleanly if behind and resolve any conflicts without dropping upstream fixes).
- Catch cross-PR integration drift (removed kwargs, renamed endpoints, changed UI contracts) *before* CI or reviewers see it.

### 2. Local CI Lanes & Targeted Verification
- Run the repo's local CI verification (e.g., `scripts/ci/lane.py` or affected unit, lint, typecheck, and contract suites) on the merged state.
- Do **not** append `Lanes-Skipped` unless a genuine unfixable environment blocker exists; if local tooling has a small fixable bug, note it clearly for the user.
- Record exact commands and pass counts (e.g., `unit-python: 148 passed`, `vitest: 3,709 passed`).

### 3. Diff Hygiene Audit (`git diff origin/main...HEAD`)
Scan added lines (`+`) and reject/flag:
- Band-aids: added `sleep()`, arbitrary retry loops, or unmeasured timeout bumps.
- Unjustified suppressions: net-new `# noqa`, `# type: ignore`, `@ts-ignore`, `eslint-disable`, `// nolint`, or unconditional `.skip` (benign env guards like `skipif(not docker)` are fine).
- Leftover debug logs, unused helpers, or dead code paths that should have been deleted.

### 4. Draft ≤1,500-Char Plain-English Behavioral PR Summary
Keep the top `## Summary` scannable in <30 seconds (no 7,000-char agent file dumps!):

```markdown
## Summary
- **Problem / Need:** Plain-English user, operator, or CI behavior before this change (cite triggering PR/issue if applicable).
- **Root Cause / Design:** Exact causal mechanism or bounded design decision (+ key Non-Goals).
- **Change:** What invariant now holds (and what dead paths were deleted).
- **Adversarial & Formal Check:** 1 line summarizing Stage 4/5 results (e.g. `0 surviving findings after probing auth, pools, rollout on merge with main <sha>`).
- **Verified on `origin/main` (`<short-sha>`):** Exact local lanes & test counts run.

<details>
<summary>Changed files & detailed notes</summary>
...
</details>
```

### 5. Clean Handoff (Stop Before Merge)
- Update the draft PR description (or print the summary if no PR is open yet).
- Ask the user whether to mark ready (`gh pr ready`) if still draft—or leave ready for human review. **Stop here. Never merge.**
