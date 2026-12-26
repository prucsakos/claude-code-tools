#!/usr/bin/env node
// Builds the copies of baked/CLAUDE.md, the single source of the global instructions.
// Codex and Antigravity use the source text as it is.
//   node baked/build.mjs          write the files
//   node baked/build.mjs --check  exit with 1 when a file is out of date
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const BAKED = dirname(fileURLToPath(import.meta.url));

// The chat apps run no commands, subagents or unattended work. A rule is named by the text
// it starts with, and an unknown name stops the build, so a renamed rule cannot slip back in.
const CHAT_APP_OMITTED = [
  "Give every command, search and subagent",
  "In long work",
  "Use subagents",
  "After long unattended work",
];
const CHAT_APP_LIMIT = 1500; // ChatGPT Free and Go; paid plans allow 5,000

export function buildAll(source) {
  const rules = source.split("\n").filter((line) => line.startsWith("- "));
  const omitted = CHAT_APP_OMITTED.map((name) => findRule(rules, name));
  const chatApp = removeEmptySections(source.split("\n").filter((line) => !omitted.includes(line)).join("\n"));
  if (chatApp.length > CHAT_APP_LIMIT) {
    throw new Error(`chat-app.md has ${chatApp.length} characters, the limit is ${CHAT_APP_LIMIT}`);
  }
  return { "../CLAUDE.md": source, "chat-app.md": chatApp };
}

function findRule(rules, name) {
  const matches = rules.filter((rule) => rule.startsWith(`- ${name}`));
  if (matches.length !== 1) {
    throw new Error(`Expected one rule starting with "${name}", found ${matches.length}`);
  }
  return matches[0];
}

function removeEmptySections(text) {
  const sections = text.split(/^(?=# )/m).filter((section) => section.includes("\n- "));
  return `${sections.join("").trimEnd()}\n`;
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
