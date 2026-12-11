// Codex CLI status line over the Model Context Protocol (stdio).
const { createInterface } = require("node:readline");
const { ARROW, COLOR, contextInfo, diffStats, pctBg, pctColor, repoName, timeUntil } = require("./statusline");

const uri = "ui://powerline/footer";
const mimeType = "application/json";
const tool = {
  name: "powerline",
  title: "Powerline",
  description: "Displays the Codex terminal footer.",
  inputSchema: { type: "object", properties: {} },
  _meta: { "openai/ui": { entrypoints: [{ type: "statusline", resourceUri: uri }] } },
};

function text(value, color = COLOR.white, bold = false) {
  return {
    type: "text",
    props: { color, weight: bold ? "bold" : "normal", preserveWhitespace: true },
    children: [value],
  };
}

function usageFields(limits) {
  const plan = limits.find(l => l.limit_id === "codex") ?? (limits.length === 1 ? limits[0] : null);
  const windows = [plan?.primary_limit, plan?.secondary_limit];
  const fields = [];
  for (const [minutes, label] of [[300, "5h"], [10080, "7d"]]) {
    const win = windows.find(w => w?.window_minutes === minutes);
    if (!Number.isFinite(win?.used_percent)) continue;
    if (fields.length) fields.push(text("  "));
    fields.push(text(label + " ", COLOR.label), text(Math.round(win.used_percent) + "%", pctColor(win.used_percent), true));
    const reset = minutes === 300 && timeUntil(win.resets_at);
    if (reset) fields.push(text(" ↻" + reset, COLOR.label));
  }
  return fields;
}

function render(state) {
  const { workspace, model, usage } = state?.thread ?? {};
  if (!workspace?.cwd) return null;
  const segments = [];
  function add(background, ...fields) {
    segments.push({ background, fields });
  }
  add(COLOR.repoBg, text(repoName(workspace.cwd), COLOR.white, true));
  const effort = model?.reasoning_level;
  add(COLOR.modelBg, text(model?.display_name || model?.id || "Codex"),
    ...(effort ? [text(" · ", COLOR.label), text(effort)] : []));
  const context = usage?.context;
  if (Number.isFinite(context?.used_tokens) || Number.isFinite(context?.used_percentage)) {
    const { tokens, pct } = contextInfo({ context_window: context });
    const count = Number.isFinite(context.used_tokens) ? tokens + " " : "";
    add(pctBg(pct), text(`ctx ${count}${pct}%`, COLOR.white, pct >= 85));
  }
  const limits = usageFields(state.account?.rate_limits ?? []);
  if (limits.length) add(COLOR.usageBg, ...limits);
  const diff = diffStats(workspace.cwd);
  if (diff.files) {
    add(COLOR.diffBg, text("+" + diff.added, COLOR.ok), text(" −" + diff.removed, COLOR.crit),
      text(` ${diff.files}f`, COLOR.label));
  }
  const children = segments.map(({ background, fields }, i) => ({
    type: "row", props: { gap: 0, background },
    children: [
      ...(i ? [text(ARROW, segments[i - 1].background)] : []),
      text(" "), ...fields, text(" "),
    ],
  }));
  children.push(text(ARROW, segments.at(-1).background));
  return { type: "row", props: { gap: 0, wrap: "wrap" }, children };
}

function respond(method, params = {}) {
  switch (method) {
    case "initialize":
      return { protocolVersion: "2025-06-18", capabilities: { tools: {}, resources: {} },
        serverInfo: { name: "powerline", version: "1.0.0" } };
    case "ping": return {};
    case "tools/list": return { tools: [tool] };
    case "tools/call":
      if (params.name === tool.name) return { content: [{ type: "text", text: uri }] };
      break;
    case "resources/list": return { resources: [{ uri, name: "footer", mimeType }] };
    case "resources/templates/list": return { resourceTemplates: [] };
    case "resources/read":
      if (params.uri === uri) {
        const state = params._meta?.["com.openai/codex-statusline-state"];
        return { contents: [{ uri, mimeType, text: JSON.stringify(render(state)) }] };
      }
      break;
    default: throw { code: -32601, message: "Method not found" };
  }
  throw { code: -32602, message: "Invalid parameters" };
}

createInterface({ input: process.stdin }).on("line", line => {
  const reply = { jsonrpc: "2.0", id: null };
  try {
    const request = JSON.parse(line);
    if (!request?.method) throw { code: -32600, message: "Invalid request" };
    if (!("id" in request)) return;
    reply.id = request.id;
    reply.result = respond(request.method, request.params);
  } catch (error) {
    reply.error = error instanceof SyntaxError ? { code: -32700, message: "Parse error" }
      : Number.isInteger(error.code) ? error : { code: -32603, message: "Internal error" };
  }
  console.log(JSON.stringify(reply));
});
