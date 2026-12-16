const test = require("node:test");
const assert = require("node:assert/strict");
const { execSync, execFileSync } = require("node:child_process");
const { join } = require("node:path");
const promptTime = require("./portable/format.cjs");

test("two prompts six hours apart cross midnight and a Budapest clock change", () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = "Europe/Budapest";
    const first = new Date("2026-10-24T21:15:00Z");
    const later = new Date(first.getTime() + 6 * 3_600_000);
    assert.equal(promptTime(first), "Prompt time: 24 23:15:00");
    assert.equal(promptTime(later), "Prompt time: 25 04:15:00");
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test("only the local day, hour, minute and second appear, with leading zeros", () => {
  assert.equal(promptTime(new Date(2026, 11, 16, 22, 11, 35)), "Prompt time: 16 22:11:35");
  assert.equal(promptTime(new Date(2027, 0, 1, 0, 2, 3, 456)), "Prompt time: 01 00:02:03");
});

const input = JSON.stringify({ hook_event_name: "UserPromptSubmit", prompt: "private".repeat(20000) });

function checkTime(value, timeZone, start) {
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone, day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
    hourCycle: "h23",
  });
  const end = Date.now();
  for (let instant = start - start % 1000; instant <= end; instant += 1000) {
    const parts = Object.fromEntries(clock.formatToParts(instant).map(p => [p.type, p.value]));
    if (value === `Prompt time: ${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`) return;
  }
  assert.fail(`Unexpected local timestamp for ${timeZone}: ${value}`);
}

test("Claude Code and Codex both return only model context from outside the plugin directory", () => {
  for (const host of [".claude-plugin", ".codex-plugin"]) {
    const manifest = require(`./${host}/plugin.json`);
    const { hooks } = require(manifest.hooks);
    assert.deepEqual(Object.keys(hooks), ["UserPromptSubmit"]);
    const [{ hooks: [{ command }] }] = hooks.UserPromptSubmit;
    const start = Date.now();
    const result = JSON.parse(execSync(command, {
      cwd: __dirname + "/..", input,
      env: { ...process.env, TZ: "America/St_Johns", CLAUDE_PLUGIN_ROOT: __dirname },
    }));
    const context = result.hookSpecificOutput.additionalContext;
    assert.deepEqual(result, { hookSpecificOutput: {
      hookEventName: "UserPromptSubmit", additionalContext: context,
    } });
    checkTime(context, "America/St_Johns", start);
  }
});

test("portable hook supplies only additional_context, using Kathmandu local time", () => {
  const root = join(__dirname, "portable");
  const [{ command, args }] = require("./portable/hooks.json").hooks.UserPromptSubmit;
  const start = Date.now();
  const result = JSON.parse(execFileSync(command, args.map(arg => arg.replace("${PLUGIN_ROOT}", root)), {
    cwd: root, input, env: { ...process.env, TZ: "Asia/Kathmandu" },
  }));
  assert.deepEqual(Object.keys(result), ["additional_context"]);
  checkTime(result.additional_context, "Asia/Kathmandu", start);
});
