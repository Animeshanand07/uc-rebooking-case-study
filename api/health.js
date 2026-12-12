import { provider } from "../lib/llm.js";
export default function handler(req, res) { res.status(200).json({ ok: true, ai: provider() }); }
