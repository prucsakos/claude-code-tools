# claude-code-tools

A collection of reusable [Claude Code](https://claude.com/claude-code) tools: slash commands, MCP server configs, and agent workflows. Some tools also ship a ChatGPT-compatible version under `chatgpt/`.

[Quickstart](#quickstart) · [Commands](#commands) · [Status line](#status-line) · [Skills](#skills) · [Plugins](#plugin-agentic-engineering) · [ChatGPT](#chatgpt) · [MCP](#mcp) · [Layout](#repository-layout)

## Quickstart

Install plugins (`agentic-engineering`, `preference-tracker`, `prompt-time`, `time-signal`) from this repository's marketplace (`prucsakos-tools`):

```bash
claude plugin marketplace add prucsakos/claude-code-tools
claude plugin install agentic-engineering@prucsakos-tools
claude plugin install preference-tracker@prucsakos-tools
claude plugin install prompt-time@prucsakos-tools
claude plugin install time-signal@prucsakos-tools
```

Install a command (here `/team`) for every project:

```bash
git clone https://github.com/prucsakos/claude-code-tools && cd claude-code-tools
cp commands/team.md ~/.claude/commands/
```

Install a Codex skill (here `explain`), from the same clone:

```bash
cp -R skills/explain ~/.codex/skills/
```

## Tools

| Tool | What it does |
|------|--------------|
| [`/team`](commands/team.md) | Command: run N parallel Haiku workers on a task |
| [`/explain`](commands/explain.md) | Command: explain a concept in Simplified English |
| [`/explain-simple`](commands/explain-simple.md) | Command: `/explain` without the fixed structure |
| [`/full-code-audit`](commands/full-code-audit.md) | Command: load a folder's source code into context |
| [`/my-code-simplify`](commands/my-code-simplify.md) | Command: simplify current changes, keep behavior |
| [`statusline.js`](statusline/statusline.js) | Powerline status line: repo, model and effort, context, plan usage, git diff |
| [`explain`](skills/explain/) | Codex skill: version of `/explain` |
| [`explain-simple`](skills/explain-simple/) | Codex skill: version of `/explain-simple` |
| [`agentic-engineering`](plugins/agentic-engineering/) | Cross-tool plugin (Antigravity CLI, Claude Code, Codex): passive rules + Staged Delivery (`sd-00..sd-06`) + `iterative-optimization` |
| [`teaching-video`](skills/teaching-video/) | Skill: make a narrated teaching or tutorial video |
| [`prompt-time`](plugins/prompt-time/) | Add local day of the month and time to each prompt for Claude Code, Codex and compatible Antigravity clients |
| [`time-signal`](plugins/time-signal/) | Plugin: tell Claude how long it has been working, every 5 minutes |
| [`preference-tracker`](plugins/preference-tracker/) | Plugin: record taste notes to a private repo |
| [`full-code-audit`](chatgpt/full-code-audit.md) | ChatGPT prompt: version of `/full-code-audit` |
| [`my-iterative-optimization` (ChatGPT fork)](chatgpt/my-iterative-optimization/) | ChatGPT skill: independently maintained fork of the Claude Code original |
| [BlenderMCP](https://github.com/ahujasid/blender-mcp) | MCP: connect an AI client to Blender |

## Commands

Clone this repository and copy a command file into your commands directory:

```bash
git clone https://github.com/prucsakos/claude-code-tools && cd claude-code-tools

# Available in every project (user-level)
cp commands/team.md ~/.claude/commands/

# Or per-project
cp commands/team.md your-project/.claude/commands/
```

Then use it inside Claude Code. Arguments come from each command's `argument-hint`:

| Command | Arguments | Example |
|---------|-----------|---------|
| `/team` | `[N] "task description"` | `/team 4 "Refactor the API layer and add tests"` |
| `/explain` | `<topic> [--diagram mermaid\|image] [--web static\|interactive] [--video storyboard\|full]` | `/explain "Kalman filter" --diagram mermaid` |
| `/explain-simple` | `<topic> [--diagram mermaid\|image] [--web static\|interactive] [--video storyboard\|full]` | `/explain-simple "Kalman filter"` |
| `/full-code-audit` | `path to the folder to load` | `/full-code-audit src/` |
| `/my-code-simplify` | `optional scope (files, folder, PR); defaults to the current changes` | `/my-code-simplify` |

`/team` without N lets Claude pick the team size, e.g. `/team "Audit the codebase for security issues"`.

### `/team`

Spin up a team of N parallel Haiku workers to tackle a task.

```bash
cp commands/team.md ~/.claude/commands/
```

### `/explain`

Explain a concept in ASD-STE100 Simplified Technical English via reusable mental models, linked to a personal Concept Vocabulary repo.

```bash
cp commands/explain.md ~/.claude/commands/
```

### `/explain-simple`

Same ASD-STE100 rules and Concept Vocabulary as `/explain`, without the fixed explanation structure.

```bash
cp commands/explain-simple.md ~/.claude/commands/
```

### `/full-code-audit`

Load a folder's production source code into context, verbatim and unanalyzed.

```bash
cp commands/full-code-audit.md ~/.claude/commands/
```

### `/my-code-simplify`

Aggressively simplify the current changes and prune their tests, preserving behavior.

```bash
cp commands/my-code-simplify.md ~/.claude/commands/
```

## Status line

[`statusline/statusline.js`](statusline/statusline.js) is a Node.js [status line](https://code.claude.com/docs/en/statusline) script in Powerline style: colored segments joined by arrows. Example output, without colors and arrows:

```
 claude-code-tools  Opus 5.5 · high  ctx 84k/200k 42%  5h 38% ↻3h11m  7d 21%  +83 −43 1f
```

Segments, left to right:

- GitHub repo name of the current folder (falls back to the folder name)
- model and reasoning effort (`effort.level` from the status line input; hidden when the model has no effort setting)
- context tokens used / window size, and percent; the segment turns yellow from 60% and red from 85%
- plan usage of the 5-hour and 7-day limits, with time until the 5-hour limit resets (Claude.ai subscriptions only; hidden before the first reply)
- lines added and removed vs `HEAD`, and files changed (hidden when clean)

Percentages are green below 60%, yellow from 60%, red from 85%. The output uses 24-bit color and the Powerline arrow U+E0B0, so the terminal font needs Powerline glyphs (Cascadia Code or any Nerd Font). Install:

```bash
cp statusline/statusline.js ~/.claude/statusline.js
```

Then add to `~/.claude/settings.json`:

```json
"statusLine": { "type": "command", "command": "node ~/.claude/statusline.js", "padding": 1 }
```

### Codex CLI

[Powerline for Codex](statusline/codex.js) uses the same colors, thresholds and Git helpers as the Claude script. Codex sends the current thread's data over the Model Context Protocol (MCP), a local connection to the Node.js process. Fields appear as Codex supplies them. The percentages show usage, and the five-hour timer counts down to reset.

```text
demo  GPT · high  ctx 85k/100k 85%  5h 60% ↻1h9m  7d 85%  +2 −1 1f 
```

With Node.js and Git on your path, run from the repository root in PowerShell (tested with Codex CLI 0.177.1).

```powershell
$dest = New-Item -ItemType Directory -Force "$HOME/.codex/statusline"
Copy-Item statusline/statusline.js,statusline/codex.js $dest
codex mcp add powerline -- node "$dest/codex.js"
codex features enable tui_extensions_statusline
```

Add these settings under the existing `[tui]` section of `~/.codex/config.toml`, creating the section if needed. Restart Codex to load it.

```toml
status_line_use_colors = true
status_line_provider = { server = "powerline", tool = "powerline" }
```

Run the provider tests with `node --test statusline/codex.test.js`.

## Skills

### `explain` and `explain-simple` (Codex)

Codex versions of the `/explain` and `/explain-simple` commands. Copy a skill folder into your Codex skills directory:

```bash
cp -R skills/explain ~/.codex/skills/
cp -R skills/explain-simple ~/.codex/skills/
```

Then invoke it as `$explain` (or `$explain-simple`) in Codex.

### `teaching-video` (Claude Code)

Claude Code skill: turns a topic or study material (notes, a chapter, a paper, code) into a short MP4 that teaches it. Claude plans the lesson (hook, intuition, mechanism, worked example, pitfall, recap, check question), writes the narration and a storyboard, and builds one animated HTML scene per step. `make_video.py` narrates each beat with text-to-speech, seeks the scenes frame by frame in headless Chromium so the picture follows the narration, and encodes video, voice and captions with ffmpeg. Narration backends: `edge` (online Microsoft neural voices, including Hungarian; the narration text goes to Microsoft), `sapi` (Windows voices, offline) and `none` (captions only). The video is in English unless you name another language. Mode `storyboard` stops after the storyboard.

**Requires**

- Python 3.9+ (`python3` on macOS and Linux, `python` or `py -3` on Windows), `ffmpeg` and `ffprobe` on your PATH
- `python -m pip install playwright edge-tts`, then `python -m playwright install chromium`
- `python skills/teaching-video/make_video.py --doctor` checks all of these and prints the install command for each missing tool; add `--install` to run those commands and check again

```bash
cp -R skills/teaching-video ~/.claude/skills/
```

Then use it inside Claude Code:

```
/teaching-video "How a hash map finds a value"
/teaching-video storyboard "Bayes' theorem for doctors reading test results"
/teaching-video "Explain docs/architecture.md to new team members, in Hungarian"   # internal material: no online voice unless you allow it
```

## Plugin: agentic-engineering

Cross-tool plugin (Antigravity CLI, Claude Code, Codex) in [`plugins/agentic-engineering/`](plugins/agentic-engineering/) bundling shared always-on engineering guardrails ([`rules/AGENTS.md`](plugins/agentic-engineering/rules/AGENTS.md)) with two separate active skill sets:

1. Staged Delivery (`sd-00-orchestrate` .. `sd-06-verify-on-main`), a single-task engineering delivery & verification loop (`Fix` vs. `Feature`, `T1–T4`):
   - `sd-00-orchestrate`: end-to-end staged coordinator (`01` → `02` → Build → `04` → `05` → `06`, each stage when the change needs it, + run report)
   - `sd-01-pre-flight`: read-only Fix/Feature Pre-Flight Gate + Explicit Non-Goals
   - `sd-02-measure-and-prune`: real before-benchmark + dead-code pruning audit
   - `sd-03-vertical-slice`: opt-in only Day-0 stacked vertical PR plan
   - `sd-04-formal-verify`: TLA+/TLC or Lean 4 invariant proof + 1:1 runtime test mapping
   - `sd-05-adversarial-review`: isolated worktree merged with the base branch: parallel Scoped Hunters → Independent Skeptic → Runnable Reproducer
   - `sd-06-verify-on-main`: merge the live base branch, run local CI lanes, diff hygiene audit, short behavioral PR summary

2. `iterative-optimization`, a continuous, parallel multi-pillar improvement engine (formerly standalone `skills/my-iterative-optimization/`):
   - Orchestrates per-pillar metric designers and researchers, `N` parallel experimenters in isolated git worktrees, and one batch integrator fast-forwarding a dedicated run branch (`optimize/<stamp>`) without touching `BASE`.
   - Supports `optimize` (measurable metrics & composite pillar indices), `build` (features/UI with tests & screenshots), and `judged` (rubric-graded non-code repos such as theses, research, or fact-checking) across four pillar groups (Product, Reach, Engineering, Code health) or user-defined pillars.
   - Works across Antigravity CLI, Claude Code and Codex, falling back to sequential work when delegation is unavailable; requires a writable git repo and Bash (Git Bash on Windows).
   - Model tiers: researchers run on the host's most capable model at high reasoning effort; metric designers, experimenters and the integrator run on a faster, cheaper one. The names per host (Claude Code, Codex, Antigravity) are in [`SKILL.md`](plugins/agentic-engineering/skills/iterative-optimization/SKILL.md).

Staged Delivery agents (UML class diagram: a box is one role with its responsibilities, a filled diamond means "spawns and directs", a dashed arrow is what a role's output feeds; the Coordinator passes every result on):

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

`iterative-optimization` agents:

```mermaid
flowchart TD
    U["User"]
    O["Orchestrator (main agent, the session's model): writes only RUN_DIR (STATE, harnesses, reference outputs), measures MAIN in wt/measure, accepts or rejects each idea"]
    subgraph S["Subagents, spawned and directed by the orchestrator. Fast model tier unless marked: Claude Sonnet 5.5, GPT-6.2 Sol or Gemini 4 Hydrogen"]
        D["Metric designer, one per pillar, after the plan and when an index saturates: reads the repo, writes nothing but a mid-run index spec"]
        R["Researcher, one per pillar: own checkout of MAIN, writes nothing. Capable model tier at high or xhigh effort: Claude Fable 5.2, GPT-6.2 Astra or Gemini 4 Neon"]
        E["Experimenters, N divided over the pillars: one fresh agent per idea, own worktree and branch opt/ID"]
        I["Integrator, 0–1 at a time: batch worktree, cherry-picks the accepted items"]
    end
    M["MAIN: the run branch optimize/STAMP"]
    P["Pull request (with Pull request on)"]
    U -->|"plan ok, index review: ok or changes, mid-run commands"| O
    O -->|"event lines, reports, indexes to review"| U
    O -->|"pillar, targets, the user's index changes"| D
    D -->|"index spec for the user's review"| O
    O -->|"start a round: targets, lens"| R
    R -->|"ideas"| O
    O -->|"dispatch: one idea"| E
    E -->|"report"| O
    O -->|"batch of accepted items"| I
    I -->|"report: MERGED yes or no"| O
    I -->|"fast-forward"| M
    O -->|"push MAIN, create or update the PR"| P
```

**Install**

- Claude Code: `claude plugin marketplace add prucsakos/claude-code-tools` then `claude plugin install agentic-engineering@prucsakos-tools` (invoke `/agentic-engineering:sd-00-orchestrate`, `/agentic-engineering:sd-05-adversarial-review`, `/agentic-engineering:iterative-optimization`).
- Antigravity CLI: copy or link `plugins/agentic-engineering/` to `~/.gemini/config/plugins/agentic-engineering` (or `.agents/plugins/agentic-engineering`).
- Codex: register `plugins/agentic-engineering/` (uses `.codex-plugin/plugin.json` with `"skills": "./skills/"`).

**`iterative-optimization` mid-run controls, footprint, and self-checks**

- Mid-run commands: `status`, `set <value> <new>`, `idea <Target>: <text>`, `pause`, `resume`, `stop` and `stop now`.
- Commit trailers: `Optimize-Run: <YYYYMMDD-HHMM>` and `Target: <Pillar>: <Target>`.
- Leftover audit (read-only): `bash plugins/agentic-engineering/skills/iterative-optimization/footprint.sh <REPO>`.
- Full self-check suite (9 checks: `check.sh`, `source-check.sh`, `format-check.sh`, `measure-check.sh`, `index-check.sh`, `footprint-check.sh`, `seed-check.sh`, `install-check.sh`):

```bash
bash plugins/agentic-engineering/skills/iterative-optimization/checks.sh
```

## Plugin: preference-tracker

Claude Code plugin: after each Claude turn, a background worker writes taste notes when you had to step in (a correction, a follow-up question, something unclear, or a request Claude could have handled itself) and pushes them to `preferences/preferences.jsonl` in a private repository.

This repository is also a Claude Code plugin marketplace (`prucsakos-tools`):

```bash
claude plugin marketplace add prucsakos/claude-code-tools
claude plugin install preference-tracker@prucsakos-tools
```

**Requires**

- `node` and `git` on your PATH
- push access to the preference repository
- in that repository, the `.gitattributes` line `preferences/preferences.jsonl merge=union`, so notes from several machines merge

**Options**

| Option | Default (when empty) | What it sets |
|---|---|---|
| `repo_url` | `https://github.com/prucsakos/claude-preferences.git` (my private repository) | Git URL of the repository that stores the notes. Set it to use your own. |
| `model` | `claude-sonnet-5-6` | Model alias or name that extracts the notes from your messages. |

**When it writes a note**

A note is written when one of your messages shows one of these triggers:

- `correction`: you corrected, rejected or redirected what Claude did, or told it how you want things done.
- `clarification_question`: you asked a follow-up question about Claude's response or work, which shows information Claude could have given without being asked.
- `unclear_response`: you did not understand Claude's response.
- `avoidable_request`: you asked Claude to do something it could have done without asking.

**What a note looks like**

Each note is one line of JSON; it is shown formatted here. It records the trigger, the taste note (`note`), what Claude should do next time (`next_time`), a short summary of the situation, what Claude did and your words. `category` is one of `communication`, `code-style`, `architecture`, `testing`, `workflow`, `tooling`, `git`, `documentation` or `other`; `scope` is `global` or `project`; `basis` is `stated` when you said the preference in words, `inferred` when it was deduced from a question or reaction; `supersedes` is the `id` of an older note that this one replaces, or `null`. `source.project` is the name of the repository the conversation was in, or `null` outside a repository. `schema` is `2` for records written since 0.5.0; older records have no `schema` field.

```json
{
  "schema": 2,
  "id": "pref_3f9a1c2b7d4e",
  "trigger": "avoidable_request",
  "note": "After a bug fix, the user wants Claude to run the existing tests before it reports, not ask whether to run them.",
  "next_time": "Run the project's test command after a fix and report the result.",
  "category": "testing",
  "scope": "global",
  "basis": "stated",
  "context": {
    "situation": "Claude fixed a date-parsing bug and asked whether to run the tests.",
    "claude_action": "Ended its turn with \"Shall I run the tests?\"",
    "user_quote": "yes, run them"
  },
  "supersedes": null,
  "source": {
    "project": "my-app",
    "session_id": "0b6c2f4e-8a1d-4c3b-9e57-2d8f1a6b3c90",
    "prompt_uuid": "5e2d9a7c-1f3b-4a8e-b6c4-7d0e2f9a1b35",
    "timestamp": "2026-10-14T09:12:45.318Z"
  }
}
```

**Repeats**

When a message shows a trigger that an existing note already covers, no second note is written. The worker appends a repeat record that points at the note:

```json
{"schema":2,"id":"rep_8c1e5a9d2f40","repeats":"pref_3f9a1c2b7d4e","source":{"project":"my-app","session_id":"…","prompt_uuid":"…","timestamp":"…"}}
```

The number of repeat records of a note is how often you had to step in again for the same reason.

**Baking**

A bake turns the recorded notes into a short set of rules for `CLAUDE.md`: group the notes that are not superseded by theme, rank the themes by notes plus repeats, and write one rule per theme that recurs across sessions. [`baked/CLAUDE.md`](baked/CLAUDE.md) is my bake of 2026-12-25. It is a complete global `CLAUDE.md`: it merges the previous global instructions, the bake of 2026-11-24 and the notes recorded since then. The last note it read is `pref_3bde070fa31a`, and every note it used is archived, so the next bake starts with an empty list.

**The same rules in other tools**

[`baked/CLAUDE.md`](baked/CLAUDE.md) is the single source. After you edit it, run `node baked/build.mjs`. It rewrites the root `CLAUDE.md` and these files:

| File | For |
|---|---|
| [`baked/ports/AGENTS.md`](baked/ports/AGENTS.md) | Codex (`~/.codex/AGENTS.md`) and Antigravity (`~/.gemini/GEMINI.md`) |
| [`baked/ports/chat-app.md`](baked/ports/chat-app.md) | ChatGPT custom instructions on paid plans (at most 5,000 characters) and the Gemini app |
| [`baked/ports/chat-app-short.md`](baked/ports/chat-app-short.md) | ChatGPT custom instructions on Free and Go (at most 1,500 characters) |

`node --test baked/build.test.mjs` fails when a port is out of date. To install the files on Windows, with a backup of every replaced file, run in PowerShell:

```powershell
irm https://raw.githubusercontent.com/prucsakos/claude-code-tools/main/baked/install.ps1 | iex
```

**Privacy:** before a note is written, a pattern check (`plugins/preference-tracker/scripts/redact.mjs`) removes tokens, keys, passwords, email addresses and URLs from its text.

**Errors:** if a background run fails, the error is shown after the next Claude turn.

Example: after installing, work in Claude Code as usual. When you correct Claude, the next turn's background run appends a note to `preferences/preferences.jsonl` in the configured repository.

## ChatGPT

### `my-iterative-optimization` — fork

[`chatgpt/my-iterative-optimization/`](chatgpt/my-iterative-optimization/) is a **ChatGPT fork, not the main cross-tool skill** now maintained at [`plugins/agentic-engineering/skills/iterative-optimization/`](plugins/agentic-engineering/skills/iterative-optimization/). The source revision and port differences are recorded in [FORK.md](chatgpt/my-iterative-optimization/FORK.md). The plugin skill remains the single source of truth.

This is a complete skill directory with `SKILL.md`, role/workflow references, OpenAI UI metadata and a Python measurement helper. Provide the whole directory's files to ChatGPT's skill editor or `@skill-creator`; supported installation options depend on your account and surface (see the [OpenAI skill guide](https://learn.chatgpt.com/docs/build-skills)). Invoke the installed skill as `@my-iterative-optimization`. The same folder can be installed as a Codex skill and invoked as `$my-iterative-optimization`.

Execution requires a writable git checkout, git, Python 3.9+, a shell and the project's dependencies. Delegation uses the host's available worker tools and respects its limits; otherwise experiments run sequentially. Without executable repository access it produces a plan/patch and identifies unverified checks. It never assumes unattended work continues after a chat ends. See [usage and examples](chatgpt/my-iterative-optimization/FORK.md#using-this-fork).

### `full-code-audit`

ChatGPT/custom-GPT version of the full-code-audit command. [`chatgpt/full-code-audit.md`](chatgpt/full-code-audit.md) is plain prompt text, not an installable skill. Use one of:

- **Custom GPT:** paste the file's content into the GPT's *Instructions* field.
- **One-off chat:** paste the prompt, replace `{{TARGET}}` with what you're auditing (or drop that line and paste/upload the code right after the prompt).

## MCP

MCP server configs live in [`mcps/`](mcps/). See that folder's README for setup.

### BlenderMCP

Related project: [BlenderMCP](https://github.com/ahujasid/blender-mcp) connects MCP-compatible AI clients to Blender through an MCP server and Blender add-on. Install and example usage are in its README; setup notes for this repository are in [`mcps/`](mcps/).

## Plugins I use

Claude Code plugins enabled in my user settings (`name@marketplace`).

| Plugin | Marketplace |
|--------|-------------|
| `you-should-know` (`cc-plugin-you-should-know`) | `builtin` |
| `code-review` | `anthropics/claude-plugins-official` |
| `feature-dev` | `anthropics/claude-plugins-official` |
| `security-guidance` | `anthropics/claude-plugins-official` |
| `playwright` | `anthropics/claude-plugins-official` |
| `linear` | `anthropics/claude-plugins-official` |
| `github` | `anthropics/claude-plugins-official` |

## Repository layout

```
.claude-plugin/  # Plugin marketplace manifest
commands/        # Slash commands (markdown files, one per command)
statusline/      # Claude Code and Codex CLI status lines
mcps/            # MCP server configurations and docs
plugins/         # Claude Code plugins (one folder per plugin)
baked/           # Complete global CLAUDE.md, baked from my preference-tracker notes, its ports and installer
skills/          # Reusable skills, Codex unless noted (one self-contained folder per skill)
chatgpt/         # ChatGPT prompts and complete skill forks (see each tool's docs)
```

## Contributing

PRs welcome. Keep each tool self-contained and documented at the top of its file.
