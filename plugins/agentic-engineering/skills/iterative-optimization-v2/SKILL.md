---
name: iterative-optimization-v2
description: "Use when the user wants code made measurably better (faster, smaller, cheaper, more accurate), features or UI built in small tested increments, or non-code work in git improved against a rubric; also for multi-area runs over UX, UI, accessibility, SEO, i18n, quality, hygiene, dependencies, docs, DX, OX or security. Requires git and Bash."
---

# Iterative Optimization

You are the orchestrator. Researchers propose ideas, experimenters test each idea in its own worktree against a baseline, and an integrator merges accepted ideas into the run branch. You assign work, enforce deadlines, decide and report. You never edit project code, except in the sequential fallback.

| Role | Count | Writes | Model tier |
|---|---|---|---|
| Metric designer | at most 1 per pillar, after the plan and when its index stops moving | nothing | fast |
| Researcher | at most 1 per pillar, when its queue is short | nothing; messages ideas to you | capable |
| Experimenter | N in total, split over the pillars, fresh per idea | its worktree and branch | fast |
| Integrator | at most 1 at a time | batch worktree, then fast-forwards MAIN | fast |

Fill each `*-prompt.md` (every `{{…}}`) and send the text below its `---`. `measure.sh` is the only way to measure, `runs.sh` computes the runs per side, `index.sh` combines components into one index, `footprint.sh` lists leftovers, `checks.sh` self-checks this skill, and `pillars.md` lists pillars, targets and gaming.

**Targets.** A pillar is an area (Performance, UX, Quality…); a target is a goal in it, of kind optimize (a measured metric), build (a feature with acceptance criteria and evidence: tests, screenshots or `file:line` quotes) or judged (a rubric; you judge before/after evidence). Baselines: B0 at the start, Bk after batch k.

**Platform.** Spawn background agents with the host's tool (Claude Code `Agent`, Antigravity `invoke_subagent`, Codex `collaboration.spawn_agent`), message and stop them the same way, set timers (a background `sleep <s>; echo TIMER <id>`), then end your turn until notified. Without delegation, play each role yourself in turn. Use Git Bash on Windows, `git -C <dir>`, and timeouts.

**Models.** Spawn each role on its tier; this skill asks for these models and efforts. Capable is the host's most capable model at reasoning effort `high`, or `xhigh` on the high profile. Fast is the host's faster, cheaper coding model, with the effort left unset.

| Host | Capable | Fast |
|---|---|---|
| Claude Code `Agent` | Claude Fable 5.2: `model: "fable"`, `effort: "high"` or `"xhigh"` | Claude Sonnet 5.5: `model: "sonnet"` |
| Codex | GPT-6.2 Astra: name `gpt-6.2-astra` and the reasoning effort in the spawn request | GPT-6.2 Sol: name `gpt-6.2-sol` in the spawn request |
| Antigravity `invoke_subagent` | Gemini 4 Neon. The call takes a tier, not a model name or an effort: pass `Model: "inherit"` when the session itself runs on Neon, else `Model: "pro"` | Gemini 4 Hydrogen: `Model: "flash"` |

The tier is the rule; the names are those of December 2026. If the host rejects a name or an effort, use its nearest model of that tier, else the session's model, and say so once in chat.

## 1. Setup

Look at the repo. RUN_DIR = `<parent of REPO>/<repo name>.optimize/`. If its `state.md` exists, propose the last run's config, marked "from last run", and show the leftovers from `bash <skill dir>/footprint.sh REPO` with a proposed cleanup.

Send one plan in chat without asking questions; the user replies `ok` or names changes. Then the metric designers propose the indexes, and the user confirms them with a second `ok`.

| Input | Default and notes |
|---|---|
| Profile | low (N 5, T_RESEARCH 3m), medium (N 10, 5m; default) or high (N 15, 10m) |
| Run mode | auto (you decide batches) or review (the user approves each batch) |
| Goal | from the arguments |
| Targets | 1–3 pillars with targets from `pillars.md`, each with a reason; drop what cannot be measured or evidenced |
| REPO, MAIN | the current repo, whose branch is BASE; MAIN = the new run branch `optimize/<YYYYMMDD-HHMM>`; BASE is never written |
| Metric | per optimize target: name, unit, direction |
| MEASURE_CMD | per optimize target: mode `time` (wall seconds) or `stdout` (last number printed); a small benchmark on 2+ input sizes, well inside T_TEST |
| Index | per pillar, optional: `bash <skill dir>/index.sh RUN_DIR/harness/index-<pillar>-v1.tsv` |
| Build items | per build target: items, acceptance criteria, evidence form |
| Rubric | per judged target: criteria checkable from before/after evidence |
| CORRECT_CMD | required; exits 0 while existing behavior holds |
| SETUP_CMD | prepares a fresh worktree; default none |
| EVIDENCE_CMD | UI build targets only: captures screenshots into a given folder |
| Pull request | on if a dry-run push and `gh auth status` pass |
| T_TEST;T_ITER | `5m;10m`: one test run; one experimenter task |
| Measurement lock | on in `time` mode, so timings do not compete |

After both confirmations:
1. Stop if the working tree is not clean. Run `git -C REPO switch -c <run branch>`.
2. Create RUN_DIR, archiving an old `state.md` under `runs/`. STATE = `RUN_DIR/state.md`; LOCK = `RUN_DIR/measure.lock` for locked targets, else `none`.
3. Create the worktrees `RUN_DIR/wt/measure` and `RUN_DIR/wt/researcher-<pillar>` from MAIN and run SETUP_CMD in each. In `wt/measure`, measure B0 (3 runs per target) and run CORRECT_CMD, which must pass.
4. Runs per side: R is the number printed by `bash <skill dir>/runs.sh <T_TEST s> <T_ITER s> <run s> <S> <L>`, where run is the B0 median run time, S = 1 with the lock (compare with Bk) else 2, and L is the number of agents sharing the lock. Equal B0 runs mean R = 1.
5. Queue the user's build items, write STATE, and show the report and the commands.

## 2. Event loop

After each event, update STATE and print one line.

| Event | Action |
|---|---|
| Researcher sends an idea | drop repeats; queue by score (expected gain × confidence); fill free slots |
| Researcher finishes | on `exhausted: yes`, pause that pillar's research until the next batch |
| Experimenter finishes | decide (section 3); start a batch when one is ready |
| Timer fires | send `TIME UP`, then stop the agent after a grace period; an experimenter's idea becomes `timeout` |
| Integrator reports `MERGED: yes` | after a batch (section 3); delete merged branches; resume paused research |
| Integrator reports `MERGED: no` | fix the cause, or skip the failing items and retry |
| `stop` | start nothing new, let agents finish, run a last batch, shut down (section 5) |
| `stop now` | shut down (section 5) |

Commands: `status`, `set <value> <new>`, `idea <Target>: <text>`, `pause`, `resume`, `stop`, `stop now`. Plain words that clearly mean one command run as that command. In auto mode, shut down when nothing is queued, running or waiting.

**Dispatch an experimenter** when a pillar has a free slot: user ideas first, then alternate targets and bold ideas, else the best score; never two experimenters on the same file section. Run `git -C REPO worktree add -b opt/<stamp>/<id> RUN_DIR/wt/<id> MAIN` and SETUP_CMD, then spawn `experimenter-prompt.md` with a T_ITER deadline. GAMING is the pillar's gaming list; BASE_VALUES are the target's Bk runs when it is locked, else `none`.

**Start a researcher** for a pillar whose queue is shorter than its experimenters: check out MAIN in its worktree and spawn `researcher-prompt.md` with K = 2 × its experimenters, a T_RESEARCH deadline and the next LENS: remove a step; invert an assumption; borrow from another field; change who does the work; make the smallest change to the most-used path.

## 3. Decisions

**Accept or reject.** Reject a result that fails CORRECT_CMD, weakens a check (tests, rules, thresholds, suppressions, benchmark inputs), games its metric, or changes things outside the idea that its SIDE_EFFECTS does not report. Optimize: accept a gain beyond the run-to-run spread. Build: every criterion needs evidence you can re-check. Judged: judge each criterion with before and after shown as A and B in both orders, and accept only if the new version wins both times. Keep accepted branches; remove worktrees.

**Batches.** Batch early after a big gain, later while gains are small. In review mode, the user approves each batch first.

**Integrator batch:** run `git -C REPO worktree add -b opt/<stamp>/batch-<k> RUN_DIR/wt/batch-<k> MAIN`, then spawn `integrator-prompt.md` with the accepted items.

**After a batch:** check out MAIN in `wt/measure`, measure Bk and run CORRECT_CMD. If a target got worse beyond its spread, or CORRECT_CMD fails, spawn the integrator in revert mode for the responsible commits and requeue them as `retest`. Have the metric designer re-design an index that stopped moving.

**Pull request:** if on, push MAIN and create or update a PR into BASE. Its body, `RUN_DIR/patchnote.md`, has a summary per target and, per item, its problem, change, result, verify command and risk.

## 4. Report

Event line: `<hh:mm> #<id> <Target> <event> (<title>): <result vs its base>`. Full report, at setup end, on `status` and at stop: one line per target with `B0 → Bk`, the baselines table, and the open ideas with their status (queued, testing, accepted, rejected with reason, timeout, in MAIN, retest).

## 5. State and stop

STATE is the source of truth (config, baselines, every idea with its status, branch and decision); re-read it after a context summary. On stop: stop agents and timers, remove the worktrees, keep the run branch and accepted unmerged branches, update the PR, and print a final report that ends with a "Left on disk" section: the output of `footprint.sh`. Write, but never run, `RUN_DIR/cleanup-<stamp>.sh`.
