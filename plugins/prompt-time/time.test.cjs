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
    assert.equal(promptTime(first), "Prompt time: 2026-10-24T23:15:00+02:00");
    assert.equal(promptTime(later), "Prompt time: 2026-10-25T04:15:00+01:00");
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

const input = JSON.stringify({ hook_event_name: "UserPromptSubmit", prompt: "private".repeat(20000) });

function checkTime(value, offset, start) {
  assert.ok(value.endsWith(offset), value);
  const instant = Date.parse(value.slice("Prompt time: ".length));
  assert.ok(instant >= start - 999 && instant <= Date.now(), value);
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
    assert.match(context, /^Prompt time: \d{4}-\d\d-\d\dT\d\d:\d\d:\d\d-0[23]:30$/);
    checkTime(context, ":30", start);
  }
});

test("portable hook supplies only additional_context, including a quarter-hour offset", () => {
  const root = join(__dirname, "portable");
  const [{ command, args }] = require("./portable/hooks.json").hooks.UserPromptSubmit;
  const start = Date.now();
  const result = JSON.parse(execFileSync(command, args.map(arg => arg.replace("${PLUGIN_ROOT}", root)), {
    cwd: root, input, env: { ...process.env, TZ: "Asia/Kathmandu" },
  }));
  assert.deepEqual(Object.keys(result), ["additional_context"]);
  checkTime(result.additional_context, "+05:45", start);
});
