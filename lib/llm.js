// Minimal tool-using agent loop. Works with Anthropic (ANTHROPIC_API_KEY) or Google Gemini (GEMINI_API_KEY).
export function provider() {
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return null;
}

export async function runAgent({ system, user, tools = [], maxTurns = 6, maxTokens = 1800 }) {
  const p = provider();
  if (!p) throw Object.assign(new Error("No AI key configured"), { status: 503 });
  return p === "anthropic" ? anthropic({ system, user, tools, maxTurns, maxTokens }) : gemini({ system, user, tools, maxTurns, maxTokens });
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

export function parseJSON(text) {
  try { return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)); } catch { return null; }
}
