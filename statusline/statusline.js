#!/usr/bin/env node
// Claude Code status line:
//   📁 project | 🤖 model | 🧠 context tokens (used/size) + % |📊 5h/7d plan usage | ± git diffs
// Reads the status-line session JSON on stdin. Output is ANSI-colored.

const { execSync } = require("child_process");
const path = require("path");

// ── ANSI styling ──────────────────────────────────────────────────────────
const C = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  bold: "\x1b[1m",
  gray: "\x1b[90m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
};
const sep = ` ${C.gray}│${C.reset} `;

function readStdin() {
  return new Promise((resolve) => {
    let input = "";
    process.stdin.on("data", (chunk) => {
      input += chunk;
    });
    process.stdin.on("end", () => resolve(input));
  });
}

function parseJson(input) {
  try {
    return JSON.parse(input);
  } catch {
    return {};
  }
}

function runGit(cwd, args) {
  if (!cwd) return "";
  try {
    return execSync(`git ${args}`, {
      cwd,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function formatNumber(n) {
  if (!Number.isFinite(n)) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(Math.round(n));
}

function githubProjectName(cwd) {
  const remote = runGit(cwd, "remote get-url origin");
  const match = remote.match(/github\.com[:/](.+?)(?:\.git)?$/i);
  if (match) return match[1].replace(/\.git$/i, "");

  const topLevel = runGit(cwd, "rev-parse --show-toplevel");
  if (topLevel) return path.basename(topLevel);

  return cwd ? path.basename(cwd) : "no-project";
}

function contextInfo(data) {
  const cw = data.context_window || {};
  const used = Number(cw.total_input_tokens ?? cw.used_tokens ?? 0);
  const size = Number(cw.context_window_size ?? cw.total_tokens ?? 0);

  let pct = Number(cw.used_percentage);
  if (!Number.isFinite(pct)) pct = size > 0 ? (used / size) * 100 : 0;
  pct = Math.max(0, Math.min(100, Math.round(pct)));

  const tokens = size > 0 ? `${formatNumber(used)}/${formatNumber(size)}` : formatNumber(used);
  return { tokens, pct };
}

// Working-tree diff vs HEAD: total lines added / removed (tracked + staged + unstaged).
function diffStats(cwd) {
  const out = runGit(cwd, "diff --shortstat HEAD");
  if (!out) return { added: 0, removed: 0, files: 0 };
  const files = Number((out.match(/(\d+) files? changed/) || [])[1] || 0);
  const added = Number((out.match(/(\d+) insertions?/) || [])[1] || 0);
  const removed = Number((out.match(/(\d+) deletions?/) || [])[1] || 0);
  return { added, removed, files };
}

function colorForPct(pct) {
  if (pct >= 85) return C.red;
  if (pct >= 60) return C.yellow;
  return C.green;
}

// Time left until a unix-seconds reset: "2h13m", "3d4h", "45m".
function timeUntil(resetsAt) {
  const s = Number(resetsAt) - Date.now() / 1000;
  if (!Number.isFinite(s) || s <= 0) return "";
  const m = Math.floor(s / 60);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  if (d > 0) return `${d}d${h}h`;
  if (h > 0) return `${h}h${m % 60}m`;
  return `${m}m`;
}

// Plan usage limits (Claude.ai subscriptions only; absent before the first API reply).
function usageInfo(data) {
  const rl = data.rate_limits;
  if (!rl) return "";
  const win = (label, w) => {
    const pct = Number(w?.used_percentage);
    if (!Number.isFinite(pct)) return "";
    const left = timeUntil(w.resets_at);
    return (
      `${colorForPct(pct)}${label} ${Math.round(pct)}%${C.reset}` +
      (left ? `${C.gray} ↻${left}${C.reset}` : "")
    );
  };
  const segs = [win("5h", rl.five_hour), win("7d", rl.seven_day)].filter(Boolean);
  return segs.length ? `📊 ${segs.join("  ")}` : "";
}

async function main() {
  const data = parseJson(await readStdin());
  const cwd = data.workspace?.current_dir || data.cwd || process.cwd();
  const model = data.model?.display_name || data.model?.id || "unknown-model";
  const ctx = contextInfo(data);
  const diff = diffStats(cwd);

  const project = `${C.blue}📁 ${C.bold}${githubProjectName(cwd)}${C.reset}`;
  const modelStr = `${C.magenta}🤖 ${model}${C.reset}`;
  const ctxStr =
    `${C.cyan}🧠 ${ctx.tokens}${C.reset} ` +
    `${colorForPct(ctx.pct)}(${ctx.pct}%)${C.reset}`;

  const parts = [project, modelStr, ctxStr];
  const usage = usageInfo(data);
  if (usage) parts.push(usage);

  if (diff.files > 0 || diff.added > 0 || diff.removed > 0) {
    const diffStr =
      `${C.green}+${diff.added}${C.reset}${C.gray}/${C.reset}${C.red}-${diff.removed}${C.reset}` +
      `${C.gray} (${diff.files}f)${C.reset}`;
    parts.push(diffStr);
  }

  process.stdout.write(parts.join(sep));
}

main().catch(() => {
  process.stdout.write("📁 unknown │ 🤖 unknown │ 🧠 0 (0%)");
});
