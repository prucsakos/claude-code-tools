#!/usr/bin/env node
// Claude Code status line, Powerline style:
//   repo  model · effort  ctx used/size %  5h % ↻reset  7d %  +added −removed Nf
// Reads the status-line session JSON on stdin. Output uses 24-bit ANSI colors and the
// Powerline arrow U+E0B0, so the terminal font needs Powerline glyphs (Cascadia Code, a Nerd Font).

const { execSync } = require("child_process");
const path = require("path");

// ── ANSI styling ──────────────────────────────────────────────────────────
const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const ARROW = "";
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(";");
const fg = (h) => `\x1b[38;2;${hex(h)}m`;
const bg = (h) => `\x1b[48;2;${hex(h)}m`;

const COLOR = {
  white: "#ffffff",
  label: "#c9d1d9",
  repoBg: "#3b5b8c",
  modelBg: "#5e4a85",
  usageBg: "#30363d",
  diffBg: "#21262d",
  okBg: "#3d6b4a",
  warnBg: "#8a6d2f",
  critBg: "#a04a46",
  ok: "#56d364",
  warn: "#e3b341",
  crit: "#ff7b72",
};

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

// GitHub repo name of the current folder; falls back to the folder name.
function repoName(cwd) {
  const remote = runGit(cwd, "remote get-url origin");
  const match = remote.match(/github\.com[:/].+?\/(.+?)(?:\.git)?$/i);
  if (match) return match[1];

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

// Text color for a percentage on the grey usage segment.
function pctColor(pct) {
  if (pct >= 85) return COLOR.crit;
  if (pct >= 60) return COLOR.warn;
  return COLOR.ok;
}

// Background for the context segment.
function pctBg(pct) {
  if (pct >= 85) return COLOR.critBg;
  if (pct >= 60) return COLOR.warnBg;
  return COLOR.okBg;
}

// Reasoning effort of the session (low … max); absent when the model has no effort parameter.
function effortLevel(data) {
  return data.effort?.level || "";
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
function usageText(data) {
  const rl = data.rate_limits;
  if (!rl) return "";
  const label = fg(COLOR.label);
  const win = (name, w, showReset) => {
    const pct = Number(w?.used_percentage);
    if (!Number.isFinite(pct)) return "";
    const left = showReset ? timeUntil(w.resets_at) : "";
    return (
      `${label}${name} ${fg(pctColor(pct))}${BOLD}${Math.round(pct)}%${RESET}${bg(COLOR.usageBg)}` +
      (left ? `${label} ↻${left}` : "")
    );
  };
  return [win("5h", rl.five_hour, true), win("7d", rl.seven_day, false)].filter(Boolean).join("  ");
}

// Segments are { bg, text }; each ends in an arrow drawn in its own color on the next segment's background.
function renderPowerline(segments) {
  return (
    segments
      .map((seg, i) => {
        const next = segments[i + 1];
        const arrowBg = next ? bg(next.bg) : "\x1b[49m";
        return `${bg(seg.bg)} ${seg.text}${bg(seg.bg)} ${RESET}${arrowBg}${fg(seg.bg)}${ARROW}`;
      })
      .join("") + RESET
  );
}

async function main() {
  const data = parseJson(await readStdin());
  const cwd = data.workspace?.current_dir || data.cwd || process.cwd();
  const model = data.model?.display_name || data.model?.id || "unknown-model";
  const effort = effortLevel(data);
  const ctx = contextInfo(data);
  const diff = diffStats(cwd);
  const white = fg(COLOR.white);

  const segments = [
    { bg: COLOR.repoBg, text: `${white}${BOLD}${repoName(cwd)}` },
    { bg: COLOR.modelBg, text: `${white}${model}` + (effort ? `${fg(COLOR.label)} · ${white}${effort}` : "") },
    {
      bg: pctBg(ctx.pct),
      text: `${white}${ctx.pct >= 85 ? BOLD : ""}ctx ${ctx.tokens} ${ctx.pct}%`,
    },
  ];

  const usage = usageText(data);
  if (usage) segments.push({ bg: COLOR.usageBg, text: usage });

  if (diff.files > 0 || diff.added > 0 || diff.removed > 0) {
    segments.push({
      bg: COLOR.diffBg,
      text: `${fg(COLOR.ok)}+${diff.added} ${fg(COLOR.crit)}−${diff.removed}${fg(COLOR.label)} ${diff.files}f`,
    });
  }

  process.stdout.write(renderPowerline(segments));
}

module.exports = { ARROW, COLOR, contextInfo, diffStats, pctBg, pctColor, repoName, timeUntil };

if (require.main === module) {
  main().catch(() => {
    process.stdout.write("unknown │ unknown │ ctx 0%");
  });
}
