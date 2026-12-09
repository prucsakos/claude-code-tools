---
name: sd-02-measure-and-prune
description: >-
  Use before implementing a change, alone or as Stage 2 of the Staged Delivery
  loop. Takes a real before-measurement when the task has a latency,
  throughput, memory, build-time or CI-time dimension, and lists dead or
  superseded code paths to delete before new abstractions are added.
---

# 02 · Measure First & Prune

Prevent speculative optimization and additive bloat before implementation begins.

Spawn a focused Benchmark & Prune subagent, or run this pass before implementation, with two tasks.

## Part A: real before-measurement
Check whether the task has any performance, latency, throughput, memory, build-time or CI-timeout dimension.
- If YES:
  1. Write or run a minimal, reproducible measurement script against the real code path, service or historical CI telemetry (not synthetic guesses).
  2. Record a compact before-table (`config | n | p50 | p95 | wall | bottleneck`).
  3. State explicitly what is not the bottleneck, so that the builder does not optimize the wrong layer.
- If NO (purely functional / correctness change): Record `Measurement: N/A — purely functional change (no latency/throughput/timeout claim)` in one line and move immediately to Part B. Do not invent pointless benchmarks.

## Part B: pruning & deletion audit
Inspect the target files and adjacent modules to answer:
1. What existing helper already does ≥70% of this? Reuse it instead of duplicating.
2. What code paths, flags, dead adapters or obsolete tests become superseded by this change and should be deleted in the same PR?
3. What abstractions should not be introduced? Avoid single-caller wrappers and speculative registries.

## Deliverable
Return a half-page brief:
- Baseline Measurement: the table, or the 1-line `N/A`.
- Delete / Reuse List: exact `file:symbol` entries to delete or reuse during Stage 3.
