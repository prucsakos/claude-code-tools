---
name: sd-03-vertical-slice
description: >-
  Opt-in stage 2b of Staged Delivery. Splits a large multi-service feature into a
  day-0 stack of small vertical PR slices behind feature flags. Use ONLY when the
  user explicitly asks to slice vertically or to stack PRs; never automatically.
---

# 03 · Vertical Slice (user-invoked only)

> Never run this skill or suggest stacked PRs unless the user explicitly asks to slice vertically or invokes `sd-03-vertical-slice`.

Splits an epic on day 0 into small, independently testable vertical PRs (target ≤600 LOC and ≤12 files per slice), so no multi-thousand-line branch rots against `main`.

A read-only **Architect** subagent produces the stack plan:
1. **Slice by behavioral seam, never horizontally:** no PR of unused types or half-wired adapters that cannot be tested alone.
2. **Default four slices for a multi-service epic:**
   - **1 · Schema and contract:** migration, shared types, feature flag default-off, contract tests.
   - **2 · Backend:** service, runtime and auth logic behind the flag, with unit and negative behavioral tests.
   - **3 · Frontend:** UI, i18n and component tests, behind the flag if user-facing.
   - **4 · Wire-up and E2E:** enable the flag, browser or contract E2E test, delete superseded paths, docs.
3. **Per slice:** branch and base (`main` or the prior slice), files and LOC budget, a standalone verification command that passes CI alone, and the Non-Goals deferred to later slices.

Show the stack table for approval before creating branches. Never merge a slice: merging is the user's action.
