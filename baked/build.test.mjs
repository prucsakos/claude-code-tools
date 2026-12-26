import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildAll } from "./build.mjs";

const source = readFileSync(new URL("./CLAUDE.md", import.meta.url), "utf8").replaceAll("\r\n", "\n");
const countRules = (text) => text.split("\n").filter((line) => line.startsWith("- ")).length;

test("the committed files match the source", () => {
  for (const [name, text] of Object.entries(buildAll(source))) {
    const committed = readFileSync(new URL(name, import.meta.url), "utf8").replaceAll("\r\n", "\n");
    assert.equal(committed, text, name);
  }
});

test("the chat app text leaves out the four rules that need tools, and their empty heading", () => {
  const chatApp = buildAll(source)["chat-app.md"];
  assert.equal(countRules(chatApp), countRules(source) - 4);
  assert.doesNotMatch(chatApp, /subagent|# Time/);
});

test("a renamed rule stops the build", () => {
  assert.throws(() => buildAll(source.replace("- Use subagents", "- Start subagents")), /Use subagents/);
});

test("a source that outgrows the ChatGPT limit stops the build", () => {
  assert.throws(() => buildAll(`${source}\n- ${"x".repeat(1500)}\n`), /limit is 1500/);
});
