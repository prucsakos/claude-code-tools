---
name: ae-01-pre-flight
description: >-
  Stage 1 of the Agentic Engineering loop (Models 6 & 4). Runs a fast,
  read-only Fix-vs-Feature Pre-Flight Gate and writes explicit Non-Goals before
  any production code is written. Catches unplanned work, threat-model bypasses,
  legacy data breakages, and scope creep in under 5 minutes.
---

# 01 · Pre-Flight Gate & Explicit Non-Goals

Run this **before writing production code** (standalone or as Stage 1 of `ae-00-orchestrate`).

## Execution (Read-Only Scout Subagent)
Spawn a read-only **Scout subagent** (or run a read-only reconnaissance pass) to inspect callers, config defaults, existing helpers, and persisted data schemas. Do **not** edit files in this stage.

## Output Template — Choose **Fix** or **Feature**

### If the task is a **FIX** (Repairing Existing Behavior)
1. **Priority & Reality Check:** Is this actively planned/requested, and does the failure actually occur in real usage (not an unreachable threshold or observe-only path)?
2. **Root Cause & Bypass Check:** What is the exact causal mechanism? If this is a security/policy/guard fix, how could a user or model trivially route around it (e.g., via artifacts, sandbox, alternate endpoint, or shipped default config)?
3. **Legacy Data & Rollout Impact:** What happens immediately on deploy to pre-existing accounts, sessions, DB rows, or indexes created *before* this fix?
4. **Proportional Diff Budget & Non-Goals:** Maximum justifiable LOC for this defect's severity + 2–4 explicit **Non-Goals** (what we will NOT refactor or build).

### If the task is a **FEATURE** (Adding New Capability)
1. **Outcome & Priority:** Exact user/operator behavior required (1–2 plain-English sentences).
2. **Explicit Non-Goals (Scope Fence):** List 3–5 concrete things explicitly *out of scope* (e.g., no new UI surface, no marketplace, no compatibility protocol, no unrelated service moves) so coding agents cannot over-engineer.
3. **Existing-System & Security Impact:** Which existing contracts, auth boundaries, defaults, or legacy records does this touch? How must it fail closed?
4. **Verification Plan & Diff Budget:** Target LOC budget + 2–3 negative/edge behavioral test cases (denied, unverified, error, legacy states) that must exist before completion.

## Stop Conditions (Abort Before Coding)
Flag a **PRE-FLIGHT BLOCKER** and ask the user before writing code if:
- The ticket is unplanned or the trigger cannot happen in practice.
- The proposed fix leaves an obvious bypass open (broken threat model).
- Shipping the change breaks existing users/accounts without a migration/backfill plan.
- The minimum viable diff wildly exceeds the defect's severity.
