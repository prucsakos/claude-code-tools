---
name: ae-02-measure-and-prune
description: >-
  Stage 2 of the Agentic Engineering loop (Model 2). Enforces measurement-first
  benchmarking before optimizing latency/throughput/CI budgets and identifies
  dead or superseded code paths to delete before adding new abstractions.
---

# 02 · Measure First & Prune

Prevent the two classic coding-agent failure modes—**speculative optimization** and **additive bloat**—before implementation begins.

## Execution (Benchmark & Prune Subagent)
Spawn a focused subagent (or run this pass before implementation) with two concrete tasks:

### Part A — Real Before-Measurement
Check whether the task has any performance, latency, throughput, memory, build-time, or CI-timeout dimension:
- **If YES:**
  1. Write or run a minimal, reproducible measurement script against the **real** code path, service, or historical CI telemetry (not synthetic guesses).
  2. Record a compact before-table (`config | n | p50 | p95 | wall | bottleneck`).
  3. State explicitly what is **not** the bottleneck so the builder does not optimize the wrong layer.
- **If NO (purely functional / correctness change):**
  - Record `Measurement: N/A — purely functional change (no latency/throughput/timeout claim)` in one line and move immediately to Part B. Do not invent pointless benchmarks.

### Part B — Pruning & Deletion Audit
Inspect the target files and adjacent modules to answer:
1. **What existing helper already does ≥70% of this?** (Reuse instead of duplicating.)
2. **What code paths, flags, dead adapters, or obsolete tests become superseded by this change and should be DELETED in the same PR?**
3. **What abstractions should NOT be introduced** (avoid single-caller wrappers or speculative registries)?

## Deliverable
Return a crisp half-page brief:
- **Baseline Measurement:** Table (or 1-line `N/A`).
- **Delete / Reuse List:** Exact `file:symbol` entries to delete or reuse during Stage 3.
