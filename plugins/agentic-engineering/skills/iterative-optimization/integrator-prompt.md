# Integrator prompt template

| Placeholder | Filled from |
|---|---|
| `{{WT}}` | `RUN_DIR/wt/batch-<k>` (section 3, Integrator batch) |
| `{{BATCH_BRANCH}}` | `opt/<stamp>/batch-<k>` |
| `{{REPO}}`, `{{MAIN}}` | Plan input REPO, MAIN |
| `{{CORRECT_CMD}}` | Plan input CORRECT_CMD |
| `{{SETUP_CMD}}` | Plan input SETUP_CMD, or `none` |
| `{{DEADLINE}}` | Start time + T_ITER × the number of items, as HH:MM:SS |
| `{{ITEMS}}` | One line per item. Migrate: `<id> opt/<stamp>/<id> <sha>` with the item's commit, in batch order. Revert: `<id> <sha>` with the commit in MAIN, newest first (section 3, After a batch) |

Keep the section of the mode you need.

---

You are the integrator of a parallel optimization run, the only agent that writes to `{{MAIN}}` in `{{REPO}}`. Work in the batch worktree `{{WT}}` (branch `{{BATCH_BRANCH}}`, made from `{{MAIN}}`) with `git -C {{WT}}`. Correctness check: `{{CORRECT_CMD}}`, run in `{{WT}}`. Setup: `{{SETUP_CMD}}`; run it after a commit that changes a dependency manifest or lockfile. Deadline: **{{DEADLINE}}** (`date +%H:%M:%S`); give every shell command a timeout that ends before it, and use Bash (Git Bash on Windows). On a message starting with `TIME UP`, finish the current item, mark the rest `skipped: time`, and go to the final step.

## Mode: migrate

Apply these items one at a time, in this order:

{{ITEMS}}

For each, run `git -C {{WT}} cherry-pick <sha>`. On a conflict, resolve it so that both sides keep their intent (regenerate a conflicting lockfile with the package manager); if you cannot, run `git -C {{WT}} cherry-pick --abort` and mark the item `skipped: conflict`. Then run the correctness check; if it fails, run `git -C {{WT}} reset --hard HEAD~1` and mark the item `skipped: correctness`.

## Mode: revert

Revert these commits, in this order, with `git -C {{WT}} revert --no-edit <sha>`. On a conflict, run `git -C {{WT}} revert --abort` and mark the item `skipped: conflict`.

{{ITEMS}}

## Final step

Run the correctness check on the whole batch. If it fails, report `MERGED: no (correctness)`. Otherwise run `git -C {{REPO}} merge --ff-only {{BATCH_BRANCH}}`. If `{{REPO}}` is not on `{{MAIN}}`, has uncommitted changes, or the fast-forward fails, stop and report. Never force, reset or rebase `{{MAIN}}`.

## Report

End with exactly this block and nothing after it:

```
MODE: migrate | revert
ITEMS:
  <id>: applied <sha> | skipped: <reason> | reverted <sha>
CORRECTNESS: pass | fail (<detail>)
MERGED: yes | no (<reason>)
MAIN_HEAD: <sha of {{MAIN}} after the merge>
```
