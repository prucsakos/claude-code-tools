---
name: sd-02-measure-and-prune
description: >-
  Stage 2 of Staged Delivery. Takes a real before-measurement when the task has a
  latency, throughput or CI-time dimension, and lists the dead or superseded code
  to delete before anything new is added.
---

# 02 · Measure First and Prune

Stops speculative optimization and additive bloat before implementation. One subagent (or one pass) does both parts.

## A. Before-measurement

Does the task have a performance, latency, throughput, memory, build-time or CI-timeout dimension?
- **Yes:** run a minimal reproducible measurement on the **real** code path, service or CI telemetry, not a synthetic guess. Record `config | n | p50 | p95 | wall | bottleneck`, and state what is **not** the bottleneck, so the builder does not optimize the wrong layer.
- **No:** record `Measurement: N/A — purely functional change` and go to part B. Invent no benchmark.

## B. Pruning audit

From the target files and adjacent modules:
1. Which existing helper already does ≥70% of this? Reuse it.
2. Which code paths, flags, adapters or tests does this change supersede? Delete them in the same PR.
3. Which abstractions must not be introduced (single-caller wrappers, speculative registries)?

## Deliverable

Half a page: the baseline table or the `N/A` line, and the delete and reuse list as `file:symbol` entries for Stage 3.
