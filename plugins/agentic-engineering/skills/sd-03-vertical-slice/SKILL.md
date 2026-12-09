---
name: sd-03-vertical-slice
description: >-
  Stage 2b of the Staged Delivery loop (OPT-IN ONLY, Model 5). Decomposes a
  large multi-service feature or epic into a Day-0 stack of coherent vertical
  PR slices behind feature flags. CRITICAL: ONLY activate when the user EXPLICITLY asks
  to vertically slice or stack PRs. Never trigger automatically.
---

# 03 · Vertical Slice (Strictly User-Invoked Only)

Never run this skill automatically or proactively suggest splitting a task into stacked PRs unless the user explicitly asks to slice vertically or invokes `sd-03-vertical-slice`.

Goal: prevent multi-thousand-line monolith branches that rot against `main`, by decomposing an epic on Day 0 into small, independently testable, vertically coherent PRs (target ≤600 LOC / ≤12 files per slice).

Produce a Day-0 vertical stack plan in a read-only Architect subagent when you can spawn one; if you are that subagent, or cannot spawn one, produce it yourself without editing files:

1. Slice vertically by behavioral seam, never horizontally. Do not create a PR with unused types or half-wired adapters that cannot be tested on their own.
2. Default 4-slice pattern for multi-service epics:
   - Slice 1 (Schema + Contract): migration, shared types/contract, feature flag default-off, contract tests.
   - Slice 2 (Backend Enforcement): service/runtime/auth logic behind the flag, plus unit and negative behavioral tests.
   - Slice 3 (Frontend Surface): UI, i18n and unit/component tests (still behind the flag if user-facing).
   - Slice 4 (Wire-Up & E2E): enable the flag, browser/contract E2E test, delete superseded paths, docs.
3. For each slice, specify:
   - Branch name and base branch (`main` or the prior slice)
   - Exact files touched and target LOC budget
   - Standalone verification command (must pass CI independently)
   - Explicit Non-Goals deferred to later slices

Present the stack table for user approval before creating branches. Never merge any slice; merging is strictly a user-only action.
