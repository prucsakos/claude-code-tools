import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";

const MINUTE_MS = 60 * 1000;
const script = join(import.meta.dirname, "time-signal.mjs");
let dataDir;

beforeEach(() => {
  dataDir = mkdtempSync(join(tmpdir(), "time signal "));
});
afterEach(() => rmSync(dataDir, { recursive: true }));

function runHook(event, fields = {}) {
  const result = spawnSync(process.execPath, [script], {
    input: JSON.stringify({ session_id: "s1", hook_event_name: event, ...fields }),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PLUGIN_DATA: dataDir },
  });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout ? JSON.parse(result.stdout).hookSpecificOutput : null;
}

const clockFile = (name) => join(dataDir, "clocks", `${name}.json`);

function moveClockBack(name, minutes) {
  const clock = JSON.parse(readFileSync(clockFile(name), "utf8"));
  const shift = minutes * MINUTE_MS;
  writeFileSync(
    clockFile(name),
    JSON.stringify({ startedAt: clock.startedAt - shift, signaledAt: clock.signaledAt - shift }),
  );
}

test("signals after 5 minutes, then stays quiet for the next 5, and reports the total time", () => {
  assert.equal(runHook("UserPromptSubmit"), null);
  moveClockBack("s1", 4);
  assert.equal(runHook("PostToolBatch"), null);
  moveClockBack("s1", 1);
  assert.deepEqual(runHook("PostToolBatch"), {
    hookEventName: "PostToolBatch",
    additionalContext: "Time signal: This turn has been running for 5 minutes.",
  });
  assert.equal(runHook("PostToolBatch"), null);
  moveClockBack("s1", 7);
  assert.match(runHook("PostToolBatch").additionalContext, /for 12 minutes/);
});

test("a new prompt restarts the clock", () => {
  runHook("UserPromptSubmit");
  moveClockBack("s1", 30);
  runHook("UserPromptSubmit");
  assert.equal(runHook("PostToolBatch"), null);
});

test("a subagent and the main conversation keep separate clocks", () => {
  runHook("UserPromptSubmit");
  moveClockBack("s1", 10);
  assert.equal(runHook("PostToolBatch", { agent_id: "a1" }), null);
  moveClockBack("s1-a1", 6);
  assert.match(runHook("PostToolBatch", { agent_id: "a1" }).additionalContext, /^Time signal: This subagent .* 6 minutes/);
  assert.match(runHook("PostToolBatch").additionalContext, /This turn .* 10 minutes/);
});

test("starts a clock when the plugin was installed in the middle of a turn", () => {
  assert.equal(runHook("PostToolBatch"), null);
  assert.ok(existsSync(clockFile("s1")));
});

test("a new prompt removes only clocks older than 7 days", () => {
  runHook("UserPromptSubmit", { session_id: "old" });
  runHook("UserPromptSubmit", { session_id: "recent" });
  const eightDaysAgo = (Date.now() - 8 * 24 * 60 * MINUTE_MS) / 1000;
  utimesSync(clockFile("old"), eightDaysAgo, eightDaysAgo);
  runHook("UserPromptSubmit");
  assert.ok(!existsSync(clockFile("old")));
  assert.ok(existsSync(clockFile("recent")));
});
