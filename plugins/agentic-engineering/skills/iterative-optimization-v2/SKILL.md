---
name: iterative-optimization-v2
description: "Use when the user wants an unattended run that improves a project in cycles toward the goals or pillars they name, until they end it. The user gives the goals or pillars, the reason behind them, and the time to spend per cycle."
---

# Iterative Optimization v2

This is an unattended run. It works in cycles, and each cycle contains batches of improvements and innovations toward the user's goals. The run has no total time: it continues until the user explicitly asks you to end it.

## Inputs

The user gives these when calling the skill:

| Input | Meaning |
|---|---|
| Goals or pillars | What the run improves. |
| Reason | Why the user wants these goals or pillars. |
| Time per cycle | How much time to spend on each cycle. |

## Cycle time

Spend the given time on each cycle. Build explicit reminder signals that remind you of the cycle's time.

## Tiered orchestration

To save cost and time, delegate implementation and similar cheap tasks to the fast-tier model or models.

| Host | Capable tier | Fast tier |
|---|---|---|
| Claude Code | Claude Fable 5.2 | Claude Sonnet 5.5 |
| Codex | GPT-6.2 Astra | GPT-6.2 Sol |
| Antigravity | Gemini 4 Neon | Gemini 4 Hydrogen |

## Pull request

Create the pull request for the run, and update it every cycle.

## Everything else

Everything else is your decision, including the effort level.
