import { readFileSync } from "node:fs";
import { runAgent, parseJSON } from "../lib/llm.js";
const PROMPT = readFileSync(new URL("../lib/label-prompt.md", import.meta.url), "utf8");
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const text = String((req.body || {}).text || "").slice(0, 3000).trim();
  if (!text) return res.status(400).json({ error: "No review text" });
  try {
    const out = await runAgent({ system: PROMPT, user: "Review:\n" + text, maxTokens: 1200 });
    res.status(200).json({ labels: parseJSON(out.text || ""), text: out.text });
  } catch (e) { res.status(e.status === 503 ? 503 : 502).json({ error: e.message }); }
}
