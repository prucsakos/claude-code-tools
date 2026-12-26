# Time Signal

A Claude Code plugin that gives Claude a sense of time. While Claude works, it adds one line to Claude's context at most once every 5 minutes:

```text
Time signal: This turn has been running for 12 minutes.
```

The line reports only the time. What Claude does with it belongs in your `CLAUDE.md`, for example: "In long work, compare progress with time spent, and switch to a faster route when it stalls."

## Install

```sh
claude plugin marketplace update prucsakos-tools
claude plugin install time-signal@prucsakos-tools
```

Restart Claude Code. The plugin needs Node.js.

## How it works

- A new prompt starts the clock (`UserPromptSubmit`). Turns that Claude Code starts by itself, for example when a background task ends, restart it too.
- After each group of tool calls, a script checks the clock (`PostToolBatch`). Before 5 minutes it prints nothing, so it costs no tokens.
- Each subagent has its own clock, which starts at its first tool calls.

Claude Code has no timer hook, so the signal arrives only between tool calls. One long command gets no signal while it runs: give it a timeout.

## Test

```sh
node --test plugins/time-signal/scripts/time-signal.test.mjs
```
