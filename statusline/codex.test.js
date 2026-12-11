const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { mkdtempSync, writeFileSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

function exchange(...requests) {
  const input = requests.map(([method, params], id) =>
    JSON.stringify({ jsonrpc: "2.0", id, method, params })).join("\n") + "\n";
  return execFileSync(process.execPath, [join(__dirname, "codex.js")], { input, encoding: "utf8" })
    .trim().split("\n").map(line => JSON.parse(line));
}

function read(cwd, context, limits = []) {
  const thread = { workspace: { cwd }, model: { display_name: "GPT", reasoning_level: "high" },
    usage: { context } };
  return ["resources/read", { uri: "ui://powerline/footer",
    _meta: { "com.openai/codex-statusline-state": { thread, account: { rate_limits: limits } } } }];
}

function plain(node) {
  return typeof node === "string" ? node : node.children.map(plain).join("");
}

test("advertises one footer and rejects unrelated resources", () => {
  const [list, bad] = exchange(["tools/list"], ["resources/read", { uri: "file:///private" }]);
  assert.deepEqual(list.result.tools[0]._meta["openai/ui"].entrypoints,
    [{ type: "statusline", resourceUri: "ui://powerline/footer" }]);
  assert.equal(bad.error.code, -32602);
});

test("each read uses its own context and plan, including missing usage", () => {
  const limits = [{ limit_id: "codex", primary_limit: { window_minutes: 300, used_percent: 60,
    resets_at: Date.now() / 1000 + 4200 }, secondary_limit: { window_minutes: 10080, used_percent: 85 } }];
  const [full, empty] = exchange(read(tmpdir(), { used_tokens: 85000, context_window_size: 100000 }, limits),
    read(tmpdir()));
  const tree = JSON.parse(full.result.contents[0].text);
  assert.match(plain(tree), /GPT · high .*ctx 85k\/100k 85% .*5h 60% ↻1h\d+m  7d 85%/);
  assert.equal(tree.children[2].props.background, "#a04a46");
  assert.doesNotMatch(plain(JSON.parse(empty.result.contents[0].text)), /ctx|5h|7d/);
});

test("reports staged and unstaged tracked changes against HEAD", t => {
  const cwd = mkdtempSync(join(tmpdir(), "footer-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd, stdio: "pipe" });
  git("init");
  git("remote", "add", "origin", "https://github.com/example/demo.git");
  const file = join(cwd, "example");
  writeFileSync(file, "old\n");
  git("add", ".");
  git("-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "-m", "base");
  const footer = () => plain(JSON.parse(exchange(read(cwd))[0].result.contents[0].text));
  assert.doesNotMatch(footer(), /\+\d/);
  writeFileSync(file, "new\n");
  git("add", ".");
  writeFileSync(file, "new\nextra\n");
  assert.match(footer(), /demo .*\+2 −1 1f/);
});
