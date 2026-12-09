---
name: sd-01-pre-flight
description: >-
  Stage 1 of Staged Delivery. A fast read-only Fix-or-Feature Pre-Flight Gate with
  explicit Non-Goals, run before any production code. Catches unplanned work,
  threat-model bypasses, legacy-data breakage and scope creep.
---

# 01 · Pre-Flight Gate and Non-Goals

Run before writing production code, standalone or as Stage 1 of `sd-00-orchestrate`. A read-only **Scout** subagent (or a read-only pass) inspects callers, config defaults, existing helpers and persisted data schemas. Edit nothing.

## Output: four points, for a Fix or a Feature

**Fix** (repairs existing behavior)
1. **Priority and reality:** is it planned or requested, and does the failure happen in real usage, not at an unreachable threshold or on an observe-only path?
2. **Root cause and bypass:** the exact causal mechanism. For a security, policy or guard fix: how could a user or model route around it (artifacts, sandbox, another endpoint, shipped default config)?
3. **Legacy data and rollout:** what happens on deploy to accounts, sessions, DB rows or indexes created before the fix?
4. **Diff budget and Non-Goals:** the largest LOC the defect's severity justifies, and 2–4 things we will not refactor or build.

**Feature** (adds a capability)
1. **Outcome and priority:** the user or operator behavior required, in 1–2 plain sentences.
2. **Non-Goals:** 3–5 concrete things out of scope (e.g. no new UI surface, no compatibility protocol, no unrelated service moves), so the builder cannot over-engineer.
3. **Existing-system and security impact:** the contracts, auth boundaries, defaults and legacy records it touches, and how it must fail closed.
4. **Verification and diff budget:** a LOC budget and 2–3 negative or edge behavioral tests (denied, unverified, error, legacy states) that must exist before completion.

## Stop conditions

Flag a **PRE-FLIGHT BLOCKER** and ask the user before any code if:
- the ticket is unplanned, or the trigger cannot happen in practice;
- the fix leaves an obvious bypass open;
- the change breaks existing users or accounts without a migration or backfill plan;
- the smallest viable diff far exceeds the defect's severity.
