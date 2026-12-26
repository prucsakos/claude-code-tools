#!/usr/bin/env node
// Builds the instruction files for the other tools from baked/CLAUDE.md, the single source.
//   node baked/build.mjs          write the files
//   node baked/build.mjs --check  exit with 1 when a file is out of date
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const BAKED = dirname(fileURLToPath(import.meta.url));

// A rule is named by the text it starts with. An unknown or ambiguous name stops the build,
// so a rule that is renamed in CLAUDE.md cannot silently drop out of a port.
const AGENT_REPLACEMENTS = {
  // CLAUDE_EFFORT exists in Claude Code only.
  "Main agent, CLAUDE_EFFORT":
    "Main agent, high reasoning effort or a multi-file change: one red-team pass per change request before pushing or delivering.",
  "Red team:":
    "Red team: subagent or separate pass, given changes and user messages. Judge by intent; report defects and missed goals.",
};

const APP_REPLACEMENTS = {
  "Before advising on the user's own setup":
    "Before advising on the user's own setup, read its current state from files, connected apps and earlier messages.",
  "After explaining a new concept":
    "New concept explained: save it in prucsakos/concept-vocabulary via GitHub, or call it unsaved.",
};

// Rules that need a repository, a shell or subagents.
const APP_OMITTED = [
  "Main agent, CLAUDE_EFFORT",
  "Red team:",
  "Subagents:",
  "Before changing system state",
  "Test UI in a real browser",
  "User's own repos: commit",
  "Company repos: push",
  "User's own repos: merge",
  "Before handoff or status",
  "Keep PR descriptions short",
  "Preserve public interfaces",
];

const SHORT_KEPT = [
  "Purpose:",
  "Infer the user's goal",
  "Questions, reviews, ideas",
  "Unclear wording",
  "Check claims yourself",
  "Start with the verdict",
  "Lists and results",
  "Before sending",
  "Options:",
  "Explaining:",
  "How to use something",
  "Guides:",
  "Write literally",
];

const APP_LIMIT = 5000; // ChatGPT Plus, Pro, Business, Enterprise and Education
const SHORT_LIMIT = 1500; // ChatGPT Free and Go

export function buildAll(source) {
  const rules = source.split("\n").filter((line) => line.startsWith("- "));
  const agents = replaceRules(source, rules, AGENT_REPLACEMENTS);
  const appText = replaceRules(source, rules, APP_REPLACEMENTS);
  const appRules = appText.split("\n").filter((line) => line.startsWith("- "));
  const app = dropRules(appText, APP_OMITTED.map((name) => findRule(appRules, name)));
  const kept = new Set(SHORT_KEPT.map((name) => findRule(rules, name)));
  const short = rules.filter((rule) => kept.has(rule)).join("\n") + "\n";
  assertLimit("chat-app.md", app, APP_LIMIT);
  assertLimit("chat-app-short.md", short, SHORT_LIMIT);
  return {
    "../CLAUDE.md": source,
    "ports/AGENTS.md": agents,
    "ports/chat-app.md": app,
    "ports/chat-app-short.md": short,
  };
}

function findRule(rules, name) {
  const matches = rules.filter((rule) => rule.startsWith(`- ${name}`));
  if (matches.length !== 1) {
    throw new Error(`Expected one rule starting with "${name}", found ${matches.length}`);
  }
  return matches[0];
}

function replaceRules(text, rules, replacements) {
  return Object.entries(replacements).reduce(
    (result, [name, rule]) => result.replace(findRule(rules, name), () => `- ${rule}`),
    text,
  );
}

function dropRules(text, dropped) {
  const lines = text.split("\n").filter((line) => !dropped.includes(line));
  return lines.join("\n");
}

function assertLimit(name, text, limit) {
  if (text.length > limit) {
    throw new Error(`${name} has ${text.length} characters, the limit is ${limit}`);
  }
}

function main() {
  const check = process.argv.includes("--check");
  const source = readFileSync(join(BAKED, "CLAUDE.md"), "utf8").replaceAll("\r\n", "\n");
  for (const [name, text] of Object.entries(buildAll(source))) {
    const file = join(BAKED, name);
    const current = existsSync(file) ? readFileSync(file, "utf8").replaceAll("\r\n", "\n") : null;
    if (current === text) continue;
    if (check) {
      console.error(`Out of date: ${name}. Run node baked/build.mjs`);
      process.exitCode = 1;
    } else {
      writeFileSync(file, text);
      console.log(`Wrote ${name} (${text.length} characters)`);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
