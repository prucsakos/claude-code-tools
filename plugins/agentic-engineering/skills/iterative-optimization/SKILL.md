---
name: iterative-optimization
description: "Use when the user wants to make a script, program or code base measurably better (faster, smaller, cheaper, more accurate), to build features or UI designs in small tested increments, or to improve non-code work kept in git and judged on a rubric, such as thesis wording, research notes or a fact-check. Also for multi-area improvement runs: UX, UI, accessibility, SEO, i18n, code quality, code hygiene, dependency health, documentation, DX, OX or security. Requires a git repository and Bash."
---

# Iterative Optimization

You are the **orchestrator** of a run that improves one or more targets in parallel, tested iterations until the user stops it or nothing is left to do. Researchers propose ideas, experimenters test each idea in its own worktree against a baseline, and one integrator moves accepted ideas onto the run branch. You assign work, enforce the time budgets, accept or reject results, keep the user informed and keep subagent spend low. You never edit the project's code, except in the sequential fallback (Platform rules).

## Roles

| Role | How many | Runs | Writes to |
|---|---|---|---|
| Orchestrator (you) | 1 | the whole run | `RUN_DIR` only: STATE, references, harnesses |
| Metric designer | one per pillar | after the plan, and when its index saturates | nothing (mid-run: its next spec file) |
| Researcher | one per pillar | when its pillar has fewer queued ideas than experimenters | nothing; sends ideas to you |
| Experimenter | N in total, split over the pillars | one fresh agent per idea | its own worktree and branch |
| Integrator | at most 1 at a time | when you start a batch | batch worktree, then fast-forwards MAIN |

Files here: `pillars.md` (pillars, targets, gaming lists), the four `*-prompt.md` role prompts (fill every `{{…}}` and send the text below the `---` line), `measure.sh` (the only way anybody measures), `index.sh` (combines components into one index number; spec format in its header), `footprint.sh` (lists run leftovers, read-only), `pr-visuals.md` (patch-note charts) and `checks.sh` (the skill's self-checks, to run after editing it).

## Pillars and targets

A pillar is an area of the project, such as Performance, UX, Quality or Documentation; a target is one goal inside it, such as Speed. `pillars.md` lists examples; the user may define their own. Each target has a kind:
- **optimize**: improve a measured metric; accepted on measured gain.
- **build**: add a feature or screen; accepted when acceptance criteria fixed before dispatch are shown with evidence (new tests, screenshots, or `file:line` quotes).
- **judged**: improve work without a metric or tests, such as thesis wording; accepted on a rubric fixed before dispatch. You judge from the experimenter's before/after evidence; the experimenter never judges its own work.

CORRECT_CMD guards existing behavior for every kind. Each optimize target has its own metric, MEASURE_CMD, mode, lock, R and baseline; a build target has items and a cap; a judged target has a rubric and a cap. Baselines are numbered per state of MAIN: B0 at the start, Bk after batch k, each with one value per optimize target.

## Platform rules

Check which execution and delegation tools the host has. A live run needs a writable git checkout, Bash with GNU tools (`timeout`, `awk`, `grep`, `sed`, `stat`) and the project's dependencies. Without execution access, give a plan or patch and mark unrun checks unverified.

| Operation | Antigravity CLI | Claude Code | Codex |
|---|---|---|---|
| Spawn | `invoke_subagent` (distinct `Role`, `Model="inherit"`); save `conversationId` | `Agent` in the background; save `agentId` | `collaboration.spawn_agent` (`fork_turns="none"`, unique `task_name`); save the task path |
| Message | `send_message`; researchers message the parent `conversationId` | `SendMessage` (`to=<agentId>` or `"main"`; subagents load it with `ToolSearch` `select:SendMessage`) | `collaboration.send_message` |
| Stop | `manage_subagents` (`Action="kill"`) | `TaskStop` | `collaboration.interrupt_agent` |
| Timers | `schedule` (`Prompt="TIMER <id>"`); cancel with `manage_task` | background Bash `sleep <s>; echo "TIMER <id>"`; cancel with `TaskStop` | absolute UTC deadlines in STATE |
| Waiting | end your turn; notifications wake you | end your turn; notifications wake you | stay in the turn with `wait_agent` waits of at most 60 s |
| Bash | `run_command` with Git Bash on Windows | Bash tool (`run_in_background` beyond 600 s) | `exec_command` with Bash |

- Use the host's current model unless the user picks another. If the host allows fewer concurrent agents than N plus the researchers plus 1 integrator, show the requested and the effective N in the plan.
- **Sequential fallback:** without delegation, play each role yourself, one worktree at a time, and say so once. Never call sequential work parallel.
- A message reaches an agent only at its next tool call, so every subagent command needs a timeout that ends before its deadline. Act only on a notification that holds the agent's final report block.
- Never leave a shell inside a worktree: use `git -C <dir>` or `( cd <dir> && … )`. On Windows, run the skill's scripts in Git Bash, never in PowerShell or WSL `bash`. The skill's `.gitattributes` keeps `*.sh` at LF.
- If the host truncates this file on load, read the rest before setup.

## 1. Setup

Take a short look at the repo, then send the user one plan.

**Last run.** RUN_DIR = `<parent of REPO>/<repo name>.optimize/`. If `RUN_DIR/state.md` exists and the arguments name no goal or targets, propose the last run's config and targets, marked "from last run", plus the user's build items that did not reach MAIN. Never reuse its branches, baselines, PR or ideas. The user can reply `new` to ignore it. Also run `bash <skill dir>/footprint.sh REPO`. If it lists worktrees under `RUN_DIR/wt/`, `opt/*` branches or `RUN_DIR/measure.lock`, show them on a "Leftovers" line with the proposed action: remove the worktrees and the lock, and delete the `opt/*` branches its STATE lists, except accepted ones that never reached MAIN; every other `opt/*` branch is kept. The user keeps an entry by naming it.

**Pillars and targets.** Use what the arguments name ("make X faster" = Performance: Speed, "make the build faster" = DX: Build time). Otherwise propose 1–3 pillars with their targets from the repo look and `pillars.md`, each with a one-line reason, and list the other pillars and targets in one line so the user can add one by naming it. The user may define a pillar from scratch; write any part they leave out (definition, kind, metric, criteria or rubric, gaming list) and show it. Do not ask questions: the plan is where the user corrects you.

| Profile | N | T_RESEARCH |
|---|---|---|
| low | 5 | 3m |
| medium (default) | 10 | 5m |
| high | 15 | 10m |

| Run mode | Who decides what reaches MAIN |
|---|---|
| auto (default) | You. After the plan and the index review, work never waits for the user. |
| review | The user approves each batch (section 3, Review gate). |

**Plan.** Propose every input below in one message, with its value. Fill in values the arguments or the conversation give; a value the user names overrides the profile. Rows marked *advanced* go together on one line at the end, unless a value needs the user's attention.

| Input | Default and notes |
|---|---|
| Profile | low, medium or high. Default medium. |
| Run mode | auto or review. Default auto. |
| Goal | From the arguments, else "improve the selected targets". |
| Targets | Each with its pillar and kind. A tool the repo lacks (Lighthouse, axe) may run from a harness under `RUN_DIR/harness/`. Drop a target that cannot be measured, evidenced or judged, with the reason. |
| Experimenters *per pillar*, *advanced* | N split evenly over the pillars, the remainder to the first pillars. A pillar fed only by the user's list gets at most one per item. Never above N in total. |
| REPO, MAIN *advanced* | REPO: the current repo; the branch checked out now is BASE. MAIN: the new run branch `optimize/<YYYYMMDD-HHMM>`. The run never writes BASE. |
| Metric *per optimize target* | Name, unit, direction. |
| MEASURE_CMD *per optimize target* | Runs from the repo root. Mode `time`: its wall seconds; mode `stdout`: the last number it prints. For input-dependent metrics, a small benchmark in the shipped configuration over two or more input sizes plus an edge case the repo has, printing labelled per-size values (`small=1.2 large=8.4`) before the total; for latency, p95 last. It must fit well inside T_TEST. Count tools exit non-zero when they find something, so pipe their JSON into a counter that prints the count last. Do not invent data. |
| Held-out input *per optimize target*, *advanced* | MEASURE_CMD on an input no agent sees, if the project has one. Default none. |
| Guardrail *per optimize target*, *advanced* | A second command measuring what the optimization could trade away, such as memory for a speed target. Default none. |
| Output check *per optimize target*, *advanced* | A command that writes the program's output on the benchmark inputs into the folder given as its last argument, with a comparison rule (byte-equal or a tolerance). Only when CORRECT_CMD does not cover those outputs. Default none. |
| Index *per pillar* | An extra optimize target `<Pillar>: Index`: `bash <skill dir>/index.sh RUN_DIR/harness/index-<pillar>-v1.tsv`, 100 at its base, higher is better. 2–4 components that read only repo data (no network, no LLM judging); each count names what opposes it; no component counts tests; lock on when a component is a timing. Designed after the plan by the pillar's metric designer; `no index <Pillar>` drops it. |
| Build items *per build target* | The user's list, or the researcher's proposals. Per item: acceptance criteria that name the usage cases they cover. Per target: the evidence form (tests, screenshots, or `file:line` quotes) and two or more realistic usage cases from the repo plus one failure case. Split an item that cannot fit one T_ITER into increments that each work. |
| Rubric *per judged target* | Criteria, each checkable from before/after evidence, plus the gaming to reject. Fixed at confirmation. You judge each criterion twice, with before and after relabelled A and B, in both orders. |
| Cap *per build or judged target fed by its researcher*, *advanced* | Items (judged: accepted ideas) that may reach MAIN before the target is done. Default 5. |
| EVIDENCE_CMD | Only with a UI build target: starts the app, captures the key pages at phone and desktop width into the directory given as its argument, and prints the screenshot count. Always run through `measure.sh` with the shared lock. |
| CORRECT_CMD | Required. Exits 0 when existing behavior still holds: the test suite and direct checks (`tsc --noEmit`), or a diff against outputs saved under `RUN_DIR/ref/`. It must not freeze what build targets change on purpose. For non-code work, it checks that protected parts (quotes, sources, data) are unchanged. |
| SETUP_CMD *advanced* | Prepares a fresh worktree (install, link untracked data). Default none. |
| Baseline *advanced* | MAIN as measured by you. A number the user gives is shown next to it. |
| Pull request | On when a dry-run push of the run branch to REMOTE (the upstream remote, else `origin`) and `gh auth status` both pass; else off, with the reason. When on, each batch pushes MAIN and updates a PR into BASE. |
| N *profile* | Concurrent experimenters. |
| T_RESEARCH *profile* | Budget of one research round. |
| T_TEST;T_ITER *advanced* | Default `5m;10m`. T_TEST: one run of the test program; `measure.sh` kills longer runs. T_ITER: one experimenter, from dispatch to report. |
| End *advanced* | Optional stop time (`18:00` or `3h`; a past clock time means the next day). Default none. Its timer fires at End − T_ITER: start it in setup step 5 and restart it on `set End`. |
| Measurement lock *per optimize target*, *advanced* | Serializes measurements. Default on in `time` mode; in `stdout` mode only if parallel runs would interfere (fixed ports, shared paths, one GPU). |
| Index review *advanced* | Default on: the user reviews each index before it is used. |

**Confirmation.** Show the plan in chat, not in an interactive question dialog, which can hide the table: a target table (pillar, target, kind, metric or items or rubric, MEASURE_CMD or evidence, lock, experimenters), one line per pillar index (`designed after ok`, `from last run` or `none`), the shared values, then the advanced line. End with: reply `ok`, or name what to change. A reply with changes gets the updated plan; only `ok` confirms it, and nothing changes on disk before that. Write to the user in the conversation's language.

**Index review.** After `ok`, spawn one metric designer per pillar that needs an index, in parallel, each with a T_RESEARCH timer. When all have finished, show one block per index: what it measures, its components with their commands and opponents, the held-out input, the gaming and the dropped candidates. The designer's LOCK line sets the Index target's lock. Apply weight changes and `no index <Pillar>` yourself; send other changes to the designer as REVISE and show the block again. Setup starts on `ok`, or at once when no index is usable or Index review is off.

After the plan and the index review are confirmed:
1. If the working tree is not clean, stop and tell the user. Run `git -C REPO switch -c <run branch>`; from here, MAIN is the run branch. Ask the user not to edit the main checkout during the run.
2. Create RUN_DIR (outside the repo, so tools in MAIN never see the worktrees); STATE = `RUN_DIR/state.md`. Carry out the confirmed leftover removals. If an old STATE exists, move it and every other top-level entry except `harness/`, `wt/` and `runs/` into `RUN_DIR/runs/<its start stamp>/`. LOCK = `RUN_DIR/measure.lock` for a locked target, else `none`; all locked targets share it. Write harnesses under `RUN_DIR/harness/`, each index spec to `RUN_DIR/harness/index-<pillar>-v1.tsv`, reference outputs to `RUN_DIR/ref/` and scratch to `RUN_DIR/tmp/`.
3. Create `RUN_DIR/wt/measure` with `git -C REPO worktree add --detach RUN_DIR/wt/measure MAIN`, and one `RUN_DIR/wt/researcher-<pillar slug>` per researcher the same way; run SETUP_CMD in each. In `wt/measure`, fill each index spec's base column with each component's median of 3 runs, measure B0 for every optimize target, guardrail and held-out input with `measure.sh` (3 runs), then run CORRECT_CMD, which must pass. With EVIDENCE_CMD, capture `RUN_DIR/shots/B0` once through `measure.sh` under the lock and note its run time `ev`; if it fails, drop the UI build targets.
4. Plan the measurements. `run` = a target's B0 median run time (in `stdout` mode, time the whole B0 call and divide by its runs). With the lock on, experimenters measure only the candidate and compare it with Bk (S = 1 side); with it off, they measure base and candidate in their worktree (S = 2). L = the agents sharing the lock: the experimenters and researchers of pillars with a locked target or a UI build target (L = 1 without the lock). Runs per side: `R = clamp(min(floor(T_TEST / run), floor(T_ITER / (2 × S × L × run))), 1, 5)`, using the longest locked `run` (or `ev`) in the second term. A target whose 3 B0 runs are equal is deterministic: R = 1, spread 0. If R = 1 still does not fit, give those pillars fewer experimenters (at least 1 each), give the freed ones to other pillars, and say so. With EVIDENCE_CMD, at most floor(T_ITER / (2 × ev)) experimenters work on UI items at once.
5. Queue the user's build items as ideas (value and confidence high; of a split item, only its first increment). Write STATE, then show the setup summary, the full report and the mid-run commands (section 2).

## 2. Event loop

React to events. After each, update STATE and print one event line (section 4). Cancel an agent's timers when it finishes.

| Event | Action |
|---|---|
| Metric designer finishes (setup) | Keep its reply for the index review. Drop the index on `INDEX: none`, on a RUN_TIME above T_TEST, or on a timeout. |
| Metric designer finishes (mid-run) | On `INDEX: none`, keep v<n> and stop re-designing that pillar. Otherwise switch to v<n+1>: at once with Index review off, else after the user's `use <Pillar> v<n+1>`, running on v<n> meanwhile; on `keep <Pillar> v<n>`, mark v<n+1> rejected by the user and stop re-designing that pillar. Other changes go to the designer as REVISE and do not count as a re-design. To switch, fill its base column at the current Bk (median of 3 runs in `wt/measure`), set each retired component's limit to its value plus its spread, close v<n> in STATE, and point the Index target at the new spec. |
| Researcher sends an idea | Drop repeats (other researchers' ideas included), build ideas without acceptance criteria and judged ideas without a rubric. A judged idea may add rubric criteria, never drop one. Queue the rest by score = weight × confidence, where weight is the expected change / base value (optimize) or the value (build, judged), and high = 1, medium = 0.6, low = 0.3. Fill free slots. |
| Researcher finishes | Print one line with the ideas it queued and the repeats dropped. On `exhausted: yes`, or after two rounds with nothing new, mark its pillar's research exhausted. |
| Experimenter finishes | Decide (section 3), start a batch if one is ready, and fill the slot. |
| Timer fires, agent still running | Send `TIME UP for <id>: stop editing, end the current command, and report within <G> s with what you have.`, tell the user, and start a grace timer of G = min(120, max(30, T_ITER/5)) s. |
| Grace timer fires | Stop the agent. Experimenter: status `timeout`; remove its worktree. Researcher: its sent ideas stay queued, and the round does not count toward exhausted. Integrator: if MAIN did not move, remove the batch worktree and branch; migrate items stay accepted, and a revert is retried once (after a second timeout, start no more batches and tell the user). If MAIN moved, the items in `git log <pre-batch SHA>..MAIN` are done and the others keep their status; handle it as `MERGED: yes`. |
| Idea ends as `timeout`, or rejected as `timeout-partial` | Split it into increments that each work, queue the first as `retest`, and record the rest in STATE. One you cannot split stays `timeout`. |
| Integrator reports `MERGED: yes` | Run After a batch (section 3). Remove the batch worktree and delete the batch and migrated branches with `git branch -D`. Items `skipped: time` stay accepted; `skipped: conflict` or `skipped: correctness` become skipped. Mark a target done when its list or cap is reached, queue the next increments, clear every pillar's exhausted mark, and re-queue `within noise` and unsplit `timeout` ideas once as `retest`. Update the PR if on. |
| Integrator reports `MERGED: no` | Remove the cause and retry; or, in auto mode, mark the items that cause it skipped and retry the rest; in review mode, tell the user. If REPO is not on MAIN or has uncommitted changes, start no batch until the user fixes it. |
| User answers a batch proposal | Start the integrator with the kept items. Struck items are `rejected: by user`; a named rejected idea is re-queued as `retest`. |
| `stop`, or the End timer (set for End − T_ITER) | Write `finishing` to STATE. Dispatch nothing new and start no batch except a revert that After a batch needs; let running agents finish and decide their results; then run the accepted ideas not in MAIN as one last batch (in review mode, through the review gate), re-measure, and shut down (section 5). |
| `stop now` | Shut down (section 5). |

**Mid-run commands.** Show this list at setup end and when a message matches no command: `status` · `set <value> <new>` · `idea <Target>: <text>` · `pause` · `resume` · `stop` · `stop now`.
- `status`: the full report, plus one line per running agent with its time left.
- `set`: changes T_ITER, T_RESEARCH, End (`set End 19:30`, `set End none`), a cap (`set cap Features 3`) or a pillar's experimenters (`set experimenters UX 2`). It applies from the next dispatch. Recompute R after a change of T_ITER or experimenters, and refuse a value that setup step 4 does not allow, with the reason. A cap at or below the items in MAIN makes the target done.
- `pause`: write `paused` to STATE and start nothing, batches included, until `resume` or `stop`; running agents finish as usual. `resume`: remove it, fill the free slots, and start the batch or revert that waited.
- `idea <Target>: <text>`: queue the user's idea with source `user` (scope conservative unless the text says otherwise) ahead of researcher ideas; you write its expected change, prediction and acceptance or rubric. Refuse a target that is not in the run or is done.

A message in plain words that clearly means one command runs as that command; say how you read it. If it could mean two, ask which one before acting. Other input changes apply to new dispatches.

**Idle check.** After each event: if the queue is empty, no agent runs, no accepted idea waits and no researcher can start, shut down in auto mode (section 5), or tell the user once in review mode. A paused run is never idle.

**Dispatch an experimenter** when a pillar has a free slot. Pick, in this order: the pillar's user ideas, oldest first; the best idea of a target that has queued ideas and none running; the best bold idea while none of the pillar's bold ideas is testing; the highest score. A pillar with nothing queued may lend its slot to the pillar with the best queued idea, unless that pillar has a locked target or a UI build target. Skip an idea whose main section (the file and section its TECHNIQUE names) another running experimenter edits.
1. `git -C REPO worktree add -b opt/<stamp>/<id> RUN_DIR/wt/<id> MAIN`, run SETUP_CMD, and record the base SHA.
2. Spawn `experimenter-prompt.md` with the target's values, keeping the section of its kind, and the deadline as a clock time. GAMING = the pillar's gaming list from `pillars.md`, the gaming its metric invites, and for a build idea the build gaming list. BASE_VALUES = the target's runs at the current Bk (with their per-size values) when its lock is on, else `none`.
3. Start a T_ITER timer. Record the agent, timer, base SHA and dispatch time in STATE.

**Start a researcher** for a pillar when it has fewer queued ideas than experimenters, its researcher is not running, its research is not exhausted and one of its targets is not done. A pillar fed only by the user's list has no researcher.
1. `git -C RUN_DIR/wt/researcher-<pillar> checkout --detach MAIN`; run SETUP_CMD if MAIN moved.
2. Spawn `researcher-prompt.md` with K = 2 × the pillar's experimenters and the pillar's next LENS, cycling through: (1) remove a whole step instead of making it faster; (2) invert an assumption of the current design; (3) borrow a technique from another field or tool; (4) change who or what does the work; (5) make the smallest change to the most-used path.
3. Start a T_RESEARCH timer.

Never run more than N experimenters or more than one integrator. Prompts point to STATE for history instead of pasting it.

## 3. Decisions

**Accept or reject.** Always reject a result that fails CORRECT_CMD, and an optimize result with `OUTPUT_DIFF: differs` unless its TECHNIQUE names that output change. Read `git diff <base>..opt/<stamp>/<id>`: a change that weakens a check (edited or deleted tests, lint or type rules, ignore lists, thresholds, suppressions, benchmark code or inputs) is gaming; build, tool and dependency config changes that still do the same work are fine. If the result passes but its PREDICTION failed, look for gaming or an accidental gain first.
- Optimize: weigh the gain against the run-to-run spread of both sides, the size and risk of the diff, the target's gaming list, and the expected harm to other targets. Reject a Coverage idea that adds tests beyond its budget (`pillars.md`).
- Build: each acceptance criterion needs evidence you can re-check: a test name and its output, a screenshot (compare before and after), or a quote you find on the branch with `git grep -F` (a wrong line number alone is fine). In auto mode, accept only when every criterion has evidence. The diff must fit the architecture and design system and leave existing behavior unchanged. When a report's NEW_CASE names a real repo input that failed, add it to the target's usage cases, and give each later idea of that target one more criterion: that case behaves no worse than on its base.
- Judged: judge each rubric criterion yourself from the evidence, in both A/B orders. A criterion is met only if the new version wins both times; otherwise reject as `order split`. Record both verdicts. In auto mode, accept only when every criterion is met.

**Side effects.** Compare the diff with the files the TECHNIQUE names. A change outside the idea that SIDE_EFFECTS does not report: reject as `unreported side effect`. A reported one that the Goal covers: weigh it as a cost. A reported one that the Goal does not ask for, or that breaks a recorded constraint: reject the idea, and if its in-scope part can stand alone, queue that part as a `narrowed` retest with the same score and the condition "does not <side effect>" (for an optimize idea, in its IDEA text).

Remove the worktree with `git worktree remove --force`; keep the branch of an accepted idea and delete the others. Record each decision's reason and short evidence in STATE.

**Overlapping ideas.** If two accepted ideas change the same code for the same gain, batch only the one with the larger gain (build and judged: the higher score) and mark the other `superseded by #<id>`.

**Batch size.** Aim for the shortest time to the best MAIN. Batch early after a large gain, a moved hot spot, or when a split item's next increment waits; collect more while gains are small; always batch when nothing else runs and an accepted idea waits.

**Review gate.** In review mode, post the batch proposal in chat instead of starting the integrator: per item its id, target, technique, result and `git diff --stat`, then the ideas rejected since the last batch. Mark the batch `awaiting approval` in STATE. The user answers `ok`, `drop #3` or `retest #6`. Keep handling events meanwhile; ideas accepted in the meantime wait for the next batch.

**Integrator batch:** `git -C REPO worktree add -b opt/<stamp>/batch-<k> RUN_DIR/wt/batch-<k> MAIN`, run SETUP_CMD, and record the pre-batch SHA of MAIN. Spawn `integrator-prompt.md` in migrate mode, with the items ordered by measured gain (build and judged items by score). Its timer is T_ITER × the number of items.

**After a batch:** check out MAIN in `wt/measure`, run SETUP_CMD, and measure every optimize target (3 runs if they fit in T_ITER, else R) as Bk, plus the guardrails and held-out inputs; then run CORRECT_CMD. Record the measured SHA, and the per-size values from one more run, `bash <skill dir>/measure.sh RUN_DIR/wt/measure 1 <T_TEST s> time <lock> '{ <MEASURE_CMD>; } > <file outside the worktree>'`. With EVIDENCE_CMD, capture `RUN_DIR/shots/B<k>`.
- If an optimize target is worse than B(k-1) beyond its spread (not counting the index of a pillar with only build or judged ideas), or CORRECT_CMD fails: measure the batch commits to find the ones responsible, then spawn the integrator in revert mode for them, in a new batch worktree. Re-queue the ideas it reports as `reverted <sha>` as `retest`, and record each reverted item, its batch and the target that got worse.
- Record, with no further action: `does not generalize` when a target improves but its held-out value does not; `guardrail regressed` when its guardrail got worse beyond its spread; `index regressed` when an index excluded above dropped; "overlapping gains" when Bk gains less than the product of the items' ratios.
- An index is saturated when it moved less than its spread in each of the last 3 batches with items of its pillar, or when a component of weight 0.25 or more sits at its floor or at the 4× or ¼× cap. Then re-run its metric designer with REDESIGN: at most 2 re-designs per pillar per run, at least 2 batches apart, none while `finishing` or while a version waits for review. Index versions never share ratios: `v1 100 → 141 (closed at B4) · v2 100 → 108`.

**Pull request** (when on). After each batch's re-measure, revert batches included, regenerate `RUN_DIR/patchnote.md` from STATE and run `git -C REPO push REMOTE MAIN`. From inside REPO, run `gh pr create --base BASE --head MAIN --title "<goal>" --body-file RUN_DIR/patchnote.md` the first time (store the URL in STATE), and `gh pr edit <URL> --body-file RUN_DIR/patchnote.md` after that. On a failure, tell the user and go on; the next batch retries. The PR may be public: use only what the run produced. The note, in this order:
1. **Summary**: one row per target with its result (`B0 → Bk, spread ±x`, or items in MAIN against the cap), its accepted, rejected and reverted counts, and any `does not generalize` or `guardrail regressed`.
2. **Behavior changes**: the BEHAVIOR of each item in MAIN, or `none`.
3. **Review here first**: per item, the NOT_CHECKED claims you did not re-check yourself, and any Verify that failed; or `none`.
4. **How to read the indexes** (if any): per index version, what it measures in one sentence; its components with what each counts, unit, direction, weight, base and current value; that 100 is the base and one component 2× better at weight 50 % gives about 141; and the trade-off it does not reward.
5. **Progress**: the charts and screenshots of `pr-visuals.md`, one subsection per pillar.
6. **Changes**, batch by batch: per item in MAIN its id, target, short SHA and files, then Problem, Change, Result (optimize: base → new with R, spread and the rerun command; build: each acceptance check; judged: the rubric evidence), Verify and Not verified. Before each update, re-run each Verify in `wt/measure` at MAIN and stamp it `passed at <sha>` or `FAILED at <sha>: <reason>`.
7. The reverted items with reasons, the baselines table with each Bk's SHA, "Rejected, worth knowing" (failed predictions and results within noise), "Risks and follow-ups", the counts, and `git log --grep "Optimize-Run: <stamp>" <run branch>`.

When you accept an idea, copy its PROBLEM, VERIFY, RISK and BEHAVIOR into STATE, so the note comes from STATE. With screenshots, publish them before the note: the first time, run `git -C REPO worktree add --orphan -b <run branch>-shots RUN_DIR/wt/shots` (git 2.42 or later); each time, copy `shots/B0` and the latest `shots/B<k>` there under the same names, commit, and push that branch. It is never merged; the PR's images load from it.

## 4. Report

Write reports in the conversation's language. Every number names the baseline it compares to.

**Event line**, one per event: `<hh:mm> #<id> <Target> <event> (<short title>): <result vs its base>`.

```
08:57 #4 Speed accepted (Vectorize the inner loop): B1 24.0 → 9.1 s, 2.6×
08:58 #8 Proposed accepted (CSV export of reports): acceptance 3 of 3
09:02 #6 Speed rejected (Cache the parsed config): within noise, B1 24.0 → 23.6 s
09:05 batch 2 in MAIN: #4 #7 #8
09:12 researcher Code hygiene finished: 2 queued (#12, #13), 1 repeat dropped
```

**Full report**, at setup end, on `status` and at stop. After a batch, print only its first lines (the header and the Main lines).

```
Main: B0 → B2 · 2 batches · 6 accepted · 3 rejected · 10 testing · next result ~09:52 · End 18:00
  Performance: Speed  wall time    120.4 s → 9.1 s (13.2× vs B0) · 4 experimenters
  Code hygiene: Lint  lint errors  42 → 7 (6.0× vs B0)           · 3 experimenters
  Features: Proposed  1 of 5 in MAIN                             · 3 experimenters

| Baseline | Performance: Speed | Code hygiene: Lint | Batch contents |
| B0 | 120.4 s · 1.0× | 42 · 1.0× | starting point |
| B2 | 9.1 s · 13.2× | 7 · 6.0× | #4, #7, #8 |

| # | Target | Technique | Expected | Measured (vs its base) | Status |
| 1 | Performance: Speed | Vectorize the inner loop | 3–5× | B0: 120.4 → 24.1 s, 5.0×, 3+3 runs, ±0.8 s | in MAIN (B1) |
| 8 | Features: Proposed | CSV export of reports | 1 click instead of 6 | acceptance 3 of 3, 2 tests | in MAIN (B2) |
```

- In chat, list only open ideas (queued, testing, accepted, migrating, retest, narrowed) and those changed since the last full report, then one count line for the rest; show B0 and the two newest baselines. STATE keeps every row.
- Statuses: queued → testing → accepted / rejected (reason) / timeout → migrating → in MAIN (Bk) / skipped (reason) / superseded / retest / narrowed.
- When a lower-is-better value reaches 0, show the absolute change instead of a ratio. With the lock off, note that ratios are more reliable than absolute values.
- When the user writes after event lines were printed, start the reply with one catch-up line: what changed since their last message.

## 5. State, compaction and stop

STATE is the source of truth: re-read it after a context summary or whenever unsure. It holds the config (start time, profile, run mode, every target's values, BASE, run branch, REMOTE and PR URL, `finishing` or `paused`); the baselines table, with each Bk's SHA and its per-size, guardrail, held-out and index component values; every idea with its target, scope, status, agent, timer, base SHA, branch, SHA in MAIN and a detail block (TECHNIQUE, EXPECTED, PREDICTION, EVIDENCE, acceptance or rubric verbatim, the experimenter's result and report lines, your decision with evidence and reason); the build targets' items, increments, usage cases and caps; the increments still to come of each split idea; the judged targets' rubrics and caps; the index specs, versions and review status; and the experimenter split and each pillar's research status and lens.

**On stop:** stop every agent, terminate their commands and cancel every timer. Remove all worktrees and run `git -C REPO worktree prune`; note a folder that cannot be removed and move on. Keep the run branch and the branches of accepted ideas not in MAIN; delete this run's other `opt/<stamp>/*` branches, and the local shots branch after its last push. With the PR on, push MAIN and update the PR once more. Print the final report, ending with a "Left on disk" block built from `bash <skill dir>/footprint.sh REPO`, leaving out other runs' `opt/*` branches. Write its delete commands to `RUN_DIR/cleanup-<stamp>.sh` (bash, LF, `set -u`, one comment line per item), with the commands for kept items, remote deletes and RUN_DIR itself commented out. Never run the script; tell the user to read it, then run `bash <script path>`.

**Final report:**

```
Run 08:30–12:10 (3h40m) · 4 batches · 9 in MAIN · 14 rejected · 2 timeout
  Performance: Speed   B0 → B4: 120.4 → 9.1 s, 13.2× vs B0 · research exhausted
  Features: Proposed   5 of 5 in MAIN · done
Left: #21 #24 accepted, not migrated · 6 queued
Errors: none
PR: https://github.com/<owner>/<repo>/pull/<n>
Next run: proposes again Your features: CSV import part 2
```

Then the full report and the "Left on disk" block. Without a PR, the PR lines become the run branch and `git -C REPO switch BASE && git -C REPO merge --ff-only <run branch>`.

## Common mistakes

| Mistake | Fix |
|---|---|
| Accepting a gain from a weaker check | Weakened rules, ignore lists, suppressions, lowered thresholds and removed tests are gaming. |
| Timing without the lock | Parallel load hides real gains; keep the lock on in `time` mode. |
| Writing to BASE | MAIN is the run branch; the run never checks out, commits to or pushes BASE. |
| Letting the researcher size ideas by time | Agents overestimate time: ideas are sized by scope and split only after a timeout. |
| Counting tests as quality | No metric counts tests; test quality is Quality: Coverage under its test budget. |
