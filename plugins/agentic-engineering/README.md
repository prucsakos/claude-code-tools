# `agentic-engineering` Plugin

Cross-tool plugin (Antigravity CLI, Claude Code, Codex) bundling shared passive engineering guardrails with two separate active skill sets:

1. Passive Layer (`rules/AGENTS.md`), always active:
   - Vertical slicing strictly opt-in (only when you explicitly ask).
   - Root-cause only (no band-aid retries or sleeps), zero linter/type/test suppressions, prune dead code, behavioral tests, local CI lanes, and a router between the two skill sets.
2. Skill Set 1 · Staged Delivery (`sd-00-orchestrate` → `sd-06-verify-on-main`), a single-task engineering delivery & verification loop, callable standalone or automatically driven by `sd-00-orchestrate` via role-scoped subagents:
   - `sd-00-orchestrate`: End-to-end staged runner (classifies the task as `T1–T4`, runs the stages the change needs and skips the rest with a reason; `sd-03-vertical-slice` stays opt-in only)
   - `sd-01-pre-flight`: Fix vs. Feature Pre-Flight Gate + Explicit Non-Goals
   - `sd-02-measure-and-prune`: Real before-benchmark + dead-code pruning audit
   - `sd-03-vertical-slice`: Opt-in only Day-0 stacked vertical PR plan
   - `sd-04-formal-verify`: TLA+/TLC or Lean 4 invariant proof + 1:1 runtime mapping
   - `sd-05-adversarial-review`: Isolated worktree `Hunter → Skeptic → Mandatory Reproducer`
   - `sd-06-verify-on-main`: Merge the live base branch, local lanes, hygiene audit, short PR summary
3. Skill Set 2 · `iterative-optimization`, a continuous, parallel multi-pillar improvement engine:
   - Orchestrates per-pillar metric designers and researchers, `N` parallel experimenters in isolated git worktrees, and one batch integrator fast-forwarding a dedicated run branch (`optimize/<stamp>`) without touching `BASE`.
   - Supports three target kinds (`optimize` metrics & composite indices, `build` features/UI with tests & screenshots, and `judged` rubric work such as theses/research/fact-checks), three run profiles (`low`/`medium`/`high`) that set the number of parallel experimenters and the research time, `auto` vs. `review` batch modes, mid-run steering (`status`, `set`, `idea`, `pause`, `resume`, `stop`, `stop now`), automatic regression reverts, and PR patch notes.
   - Works across Antigravity CLI, Claude Code and Codex, falling back to sequential work when subagent delegation is unavailable; requires a git repository and Bash (Git Bash on Windows).
   - Model tiers: researchers run on the host's most capable model at high reasoning effort; metric designers, experimenters and the integrator run on a faster, cheaper one. The names per host (Claude Code, Codex, Antigravity) are in the skill's `SKILL.md`.
   - Self-checks: run `bash plugins/agentic-engineering/skills/iterative-optimization/checks.sh` after editing any file in `skills/iterative-optimization/`.
   - Artifact audit: run `bash plugins/agentic-engineering/skills/iterative-optimization/footprint.sh <REPO>` to list run leftovers read-only.

## Agent hierarchy and responsibilities

Each diagram is a UML class diagram: a box is one agent role with its responsibilities, a filled diamond means "spawns and directs", a dashed arrow is what one role's output feeds, and the numbers say how many agents of a role exist at a time. In the `iterative-optimization` diagram a `model tier` box lists the models per host, and a "runs on" arrow points from a role to its tier.

### Staged Delivery (`sd-00-orchestrate` → `sd-06-verify-on-main`)

The Coordinator passes every result on; no subagent talks to another directly.

```mermaid
classDiagram
    direction TB
    class User {
        confirms the Pre-Flight summary
        asks for vertical slicing, or not
        reviews and merges the PR
    }
    class Coordinator {
        <<main agent, sd-00-orchestrate>>
        classifies the task as T1-T4 Fix or Feature
        runs the stages the change needs
        spawns subagents where an independent view matters
        enforces the gate between stages
        writes the run report
    }
    class Scout {
        <<sd-01-pre-flight, read-only>>
        Pre-Flight Gate and Non-Goals
        flags a blocker before any code
    }
    class BenchmarkAndPrune {
        <<sd-02-measure-and-prune>>
        real before-measurement, or N/A
        delete and reuse list
    }
    class Architect {
        <<sd-03-vertical-slice, opt-in, read-only>>
        Day-0 stack of vertical PR slices
    }
    class Builder {
        <<Build stage>>
        the only writer of production code
        negative behavioral tests
        opens the draft PR
        fixes confirmed reproducers
    }
    class FormalSpec {
        <<sd-04-formal-verify>>
        TLA+ or Lean 4 proof, or 3-line invariant check
        maps invariants to runtime tests
    }
    class Hunter {
        <<sd-05-adversarial-review, read-only>>
        one narrow lens each
        candidate P1 and P2 claims
    }
    class Skeptic {
        <<sd-05-adversarial-review>>
        tries to disprove every claim
    }
    class Reproducer {
        <<sd-05-adversarial-review>>
        runnable reproducer per surviving claim
    }
    class Verifier {
        <<sd-06-verify-on-main>>
        merges the base branch into the branch
        local CI lanes and diff hygiene audit
        short PR summary
    }
    User "1" --> "1" Coordinator : task, confirmations
    Coordinator --> User : classification, PR for review, run report
    Coordinator "1" *-- "0..1" Scout : stage 1
    Coordinator "1" *-- "0..1" BenchmarkAndPrune : stage 2
    Coordinator "1" *-- "0..1" Architect : stage 2b
    Coordinator "1" *-- "1" Builder : stage 3
    Coordinator "1" *-- "0..1" FormalSpec : stage 4
    Coordinator "1" *-- "0..*" Hunter : stage 5
    Coordinator "1" *-- "0..1" Skeptic : stage 5
    Coordinator "1" *-- "0..*" Reproducer : stage 5
    Coordinator "1" *-- "1" Verifier : stage 6
    Scout ..> Builder : gate and Non-Goals
    BenchmarkAndPrune ..> Builder : baseline, delete list
    FormalSpec ..> Builder : counterexample
    Hunter ..> Skeptic : claims
    Skeptic ..> Reproducer : surviving claims
    Reproducer ..> Builder : confirmed reproducers
```

### `iterative-optimization`

```mermaid
classDiagram
    direction TB
    class User {
        confirms the plan and the indexes
        steers with status, set, idea, pause, resume, stop
        approves each batch in review mode
        merges the PR
    }
    class Orchestrator {
        <<main agent>>
        writes only RUN_DIR with STATE and harnesses
        measures the baselines B0 and Bk
        enforces the deadlines
        accepts or rejects each idea
        starts batches and reverts
        pushes MAIN and updates the PR
        never edits project code
        runs on the session's model
    }
    class MetricDesigner {
        <<subagent, read-only, fast tier>>
        designs the index of one pillar
        re-designs an index that stopped moving
    }
    class Researcher {
        <<subagent, read-only, capable tier>>
        reads its own checkout of MAIN
        sends ideas for one pillar
    }
    class Experimenter {
        <<subagent, fresh per idea, fast tier>>
        implements one idea
        writes its own worktree and branch
        measures or collects evidence
        never judges its own result
    }
    class Integrator {
        <<subagent, fast tier>>
        cherry-picks or reverts the batch items
        runs CORRECT_CMD
        the only writer of MAIN
    }
    class RunBranch {
        <<MAIN, optimize/STAMP>>
        holds the result
        head of the pull request
    }
    class CapableTier {
        <<model tier>>
        the host's most capable model
        reasoning effort high, xhigh on the high profile
        Claude Code - Claude Fable 5.2
        Codex - GPT-6.2 Astra
        Antigravity - Gemini 4 Neon, inherited from the session
    }
    class FastTier {
        <<model tier>>
        the host's faster, cheaper coding model
        reasoning effort left at the host's default
        Claude Code - Claude Sonnet 5.5
        Codex - GPT-6.2 Sol
        Antigravity - Gemini 4 Hydrogen
    }
    User "1" --> "1" Orchestrator : plan ok, commands
    Orchestrator --> User : event lines, reports, PR
    Orchestrator "1" *-- "0..1 per pillar" MetricDesigner : spawns
    Orchestrator "1" *-- "0..1 per pillar" Researcher : spawns
    Orchestrator "1" *-- "0..N" Experimenter : spawns
    Orchestrator "1" *-- "0..1" Integrator : spawns
    MetricDesigner ..> Orchestrator : index spec
    Researcher ..> Orchestrator : ideas
    Experimenter ..> Orchestrator : report
    Integrator ..> Orchestrator : MERGED yes or no
    Integrator --> RunBranch : fast-forwards
    Orchestrator --> RunBranch : measures, pushes
    Researcher --> CapableTier : runs on
    MetricDesigner --> FastTier : runs on
    Experimenter --> FastTier : runs on
    Integrator --> FastTier : runs on
```

## Compatibility & Install

| Host | Install | Invocation |
|---|---|---|
| Antigravity CLI (`agy`) | Copy or link this folder to `~/.gemini/config/plugins/agentic-engineering` (or `.agents/plugins/agentic-engineering` in a workspace). Loads `rules/AGENTS.md` and `skills/*/SKILL.md` natively and ignores `hooks/hooks.json`, preventing duplicate rule injection. | Activate `sd-00-orchestrate`..`sd-06-verify-on-main` or `iterative-optimization` by name |
| Claude Code (`cc`) | Install from the `prucsakos-tools` marketplace (`claude plugin install agentic-engineering@prucsakos-tools`). Loads `skills/*/SKILL.md` natively and runs `hooks/hooks.json` (`SessionStart`) to inject `rules/AGENTS.md`. | `/agentic-engineering:sd-00-orchestrate`, `/agentic-engineering:sd-05-adversarial-review`, `/agentic-engineering:iterative-optimization` |
| Codex | Uses `.codex-plugin/plugin.json` (`"skills": "./skills/"`, `"hooks": {}`). All 8 skills load natively; for always-on passive rules outside explicit skill runs, reference `rules/AGENTS.md` from `~/.codex/AGENTS.md`. | `$sd-00-orchestrate`..`$sd-06-verify-on-main` or `$iterative-optimization` |
