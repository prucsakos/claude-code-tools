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

test("AGENTS.md keeps every rule and drops the Claude-only variable", () => {
  const agents = buildAll(source)["ports/AGENTS.md"];
  assert.equal(countRules(agents), countRules(source));
  assert.doesNotMatch(agents, /CLAUDE/);
});

test("a renamed rule stops the build", () => {
  assert.throws(() => buildAll(source.replace("- Red team:", "- Reviewer:")), /Red team/);
});

test("a source that outgrows the ChatGPT limit stops the build", () => {
  assert.throws(() => buildAll(`${source}\n- ${"x".repeat(5000)}\n`), /limit is 5000/);
});
