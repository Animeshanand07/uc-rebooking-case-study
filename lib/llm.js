// Minimal tool-using agent loop. Works with Anthropic (ANTHROPIC_API_KEY), Groq (GROQ_API_KEY) or Google Gemini (GEMINI_API_KEY).
export function provider() {
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.GROQ_API_KEY) return "groq";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return null;
}

export async function runAgent({ system, user, tools = [], maxTurns = 6, maxTokens = 1800 }) {
  const p = provider();
  if (!p) throw Object.assign(new Error("No AI key configured"), { status: 503 });
  const args = { system, user, tools, maxTurns, maxTokens };
  return p === "anthropic" ? anthropic(args) : p === "groq" ? groq(args) : gemini(args);
}

async function anthropic({ system, user, tools, maxTurns, maxTokens }) {
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
  const messages = [{ role: "user", content: user }];
  const defs = tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.schema }));
  for (let turn = 0; turn < maxTurns; turn++) {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: maxTokens, system, messages, ...(defs.length ? { tools: defs } : {}) }),
    });
    const j = await r.json();
    if (!r.ok) throw Object.assign(new Error(j?.error?.message || "Anthropic error"), { status: r.status });
    messages.push({ role: "assistant", content: j.content });
    const uses = j.content.filter((b) => b.type === "tool_use");
    if (j.stop_reason !== "tool_use" || !uses.length) return { text: j.content.filter((b) => b.type === "text").map((b) => b.text).join("\n") };
    const results = [];
    for (const u of uses) {
      const t = tools.find((x) => x.name === u.name);
      let out; try { out = t ? await t.execute(u.input || {}) : { error: "unknown tool" }; } catch (e) { out = { error: String(e.message || e) }; }
      results.push({ type: "tool_result", tool_use_id: u.id, content: JSON.stringify(out) });
    }
    messages.push({ role: "user", content: results });
  }
  return { text: "" };
}

async function gemini({ system, user, tools, maxTurns, maxTokens }) {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const contents = [{ role: "user", parts: [{ text: user }] }];
  const decl = tools.map((t) => ({ name: t.name, description: t.description, parameters: t.schema }));
  for (let turn = 0; turn < maxTurns; turn++) {
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: { maxOutputTokens: maxTokens * 4 },
        ...(decl.length ? { tools: [{ functionDeclarations: decl }] } : {}) }),
    });
    const j = await r.json();
    if (!r.ok) throw Object.assign(new Error(j?.error?.message || "Gemini error"), { status: r.status });
    const content = j.candidates?.[0]?.content || { role: "model", parts: [] };
    contents.push(content);
    const calls = (content.parts || []).filter((p) => p.functionCall);
    if (!calls.length) return { text: (content.parts || []).map((p) => p.text || "").join("") };
    const parts = [];
    for (const c of calls) {
      const t = tools.find((x) => x.name === c.functionCall.name);
      let out; try { out = t ? await t.execute(c.functionCall.args || {}) : { error: "unknown tool" }; } catch (e) { out = { error: String(e.message || e) }; }
      parts.push({ functionResponse: { name: c.functionCall.name, response: out } });
    }
    contents.push({ role: "user", parts });
  }
  return { text: "" };
}

// Groq retires models often, so pick one this key can actually use.
let groqModelCache = null;
const GROQ_PREFS = ["openai/gpt-oss-120b", "moonshotai/kimi-k2-instruct-0905", "qwen/qwen3-32b", "meta-llama/llama-4-maverick-17b-128e-instruct", "openai/gpt-oss-20b", "meta-llama/llama-4-scout-17b-16e-instruct"];
export async function groqModel(force = false) {
  if (process.env.GROQ_MODEL && !force) return process.env.GROQ_MODEL;
  if (groqModelCache && !force) return groqModelCache;
  const r = await fetch("https://api.groq.com/openai/v1/models", { headers: { authorization: "Bearer " + process.env.GROQ_API_KEY } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error("Groq " + r.status + ": " + (j?.error?.message || "could not list models")), { status: 502 });
  const ids = (j.data || []).filter((m) => m.active !== false).map((m) => m.id);
  const chat = ids.filter((id) => !/whisper|guard|tts|orpheus|playai|distil|compound|prompt/i.test(id));
  groqModelCache = GROQ_PREFS.find((m) => ids.includes(m)) || chat.find((id) => /gpt-oss|llama|qwen|kimi/i.test(id)) || chat[0];
  if (!groqModelCache) throw Object.assign(new Error("No Groq chat model available for this key"), { status: 502 });
  return groqModelCache;
}

async function groq(args) {
  try { return await groqRun(args, await groqModel()); }
  catch (e) {
    if (!/Groq 404|decommission|does not exist|model_not_found/i.test(e.message)) throw e;
    groqModelCache = null;
    return groqRun(args, await groqModel(true)); // configured model is gone: pick a live one
  }
}

async function groqRun({ system, user, tools, maxTurns, maxTokens }, model) {
  const messages = [{ role: "system", content: system }, { role: "user", content: user }];
  const defs = tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.schema } }));
  for (let turn = 0; turn < maxTurns; turn++) {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + process.env.GROQ_API_KEY },
      body: JSON.stringify({ model, messages, max_tokens: maxTokens, temperature: 0.3, ...(/gpt-oss/.test(model) ? { reasoning_effort: "low" } : {}), ...(defs.length ? { tools: defs, tool_choice: "auto" } : {}) }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error("Groq " + r.status + ": " + (j?.error?.message || "error")), { status: r.status === 503 ? 502 : r.status });
    const msg = j.choices?.[0]?.message || {};
    messages.push({ role: "assistant", content: msg.content || null, ...(msg.tool_calls ? { tool_calls: msg.tool_calls } : {}) });
    if (!msg.tool_calls || !msg.tool_calls.length) return { text: msg.content || "" };
    for (const c of msg.tool_calls) {
      const t = tools.find((x) => x.name === c.function?.name);
      let input = {}; try { input = JSON.parse(c.function?.arguments || "{}"); } catch {}
      let out; try { out = t ? await t.execute(input) : { error: "unknown tool" }; } catch (e) { out = { error: String(e.message || e) }; }
      messages.push({ role: "tool", tool_call_id: c.id, content: JSON.stringify(out) });
    }
  }
  return { text: "" };
}

export function parseJSON(text) {
  try { return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)); } catch { return null; }
}
