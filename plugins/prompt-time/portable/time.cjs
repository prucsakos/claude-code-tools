const promptTime = require("./format.cjs");

// Drain the host's input without parsing, storing or echoing the prompt.
process.stdin.resume();
const context = promptTime(new Date());
console.log(JSON.stringify(process.argv[2] === "--portable"
  ? { additional_context: context }
  : { hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: context } }));
