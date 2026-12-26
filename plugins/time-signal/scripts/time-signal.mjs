// UserPromptSubmit and PostToolBatch hook. The first starts the clock of a turn. The second
// runs before each request that follows tool calls, and adds the elapsed time to Claude's
// context when at least 5 minutes have passed since the turn started or since the last signal.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MINUTE_MS = 60 * 1000;
const SIGNAL_INTERVAL_MS = 5 * MINUTE_MS;
const CLOCK_MAX_AGE_MS = 7 * 24 * 60 * MINUTE_MS;

const dataDir = process.env.CLAUDE_PLUGIN_DATA;
if (!dataDir) {
  console.error("time-signal: CLAUDE_PLUGIN_DATA is not set");
  process.exit(1);
}
const input = JSON.parse(readFileSync(0, "utf8"));
const now = Date.now();

const clockDir = join(dataDir, "clocks");
mkdirSync(clockDir, { recursive: true });
// A subagent has its own clock. It gets no prompt event, so its clock starts at its first tool calls.
const clockName = input.agent_id ? `${input.session_id}-${input.agent_id}` : input.session_id;
const clockFile = join(clockDir, `${clockName}.json`);

if (input.hook_event_name === "UserPromptSubmit") {
  removeOldClocks();
  writeClock({ startedAt: now, signaledAt: now });
} else if (!existsSync(clockFile)) {
  writeClock({ startedAt: now, signaledAt: now });
} else {
  const clock = JSON.parse(readFileSync(clockFile, "utf8"));
  if (now - clock.signaledAt >= SIGNAL_INTERVAL_MS) {
    writeClock({ ...clock, signaledAt: now });
    const total = Math.floor((now - clock.startedAt) / MINUTE_MS);
    const subject = input.agent_id ? "This subagent" : "This turn";
    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PostToolBatch",
          additionalContext: `Time signal: ${subject} has been running for ${total} minutes.`,
        },
      }),
    );
  }
}

function writeClock(clock) {
  writeFileSync(clockFile, JSON.stringify(clock));
}

function removeOldClocks() {
  for (const name of readdirSync(clockDir)) {
    const file = join(clockDir, name);
    // Another session may remove the same file first.
    const stats = statSync(file, { throwIfNoEntry: false });
    if (stats && now - stats.mtimeMs > CLOCK_MAX_AGE_MS) rmSync(file, { force: true });
  }
}
