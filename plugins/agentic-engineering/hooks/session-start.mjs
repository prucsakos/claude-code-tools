// Cross-platform SessionStart hook for Claude Code.
// Reads rules/AGENTS.md from this plugin root and injects it once via hookSpecificOutput.additionalContext.
// Note: Antigravity loads rules/AGENTS.md natively and ignores hooks/hooks.json on native plugins.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const rulesPath = join(here, "..", "rules", "AGENTS.md");

let content = "";
try {
  content = readFileSync(rulesPath, "utf8").trim();
} catch (err) {
  console.log("{}");
  process.exit(0);
}

if (!content) {
  console.log("{}");
  process.exit(0);
}

console.log(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "SessionStart",
      additionalContext: content,
    },
  }),
);
