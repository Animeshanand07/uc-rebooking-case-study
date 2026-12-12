import { provider, groqModel } from "../lib/llm.js";
export default async function handler(req, res) {
  const ai = provider(), out = { ok: true, ai };
  if (ai === "groq" && /[?&]model=1/.test(req.url || "")) {
    try { out.model = await groqModel(); } catch (e) { out.model_error = e.message; }
  }
  res.status(200).json(out);
}
