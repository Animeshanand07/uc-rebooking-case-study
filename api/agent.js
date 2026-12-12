import { runAgent, parseJSON } from "../lib/llm.js";
import { APP_LABEL, price_reference, warranty_card, home_care_due, SYSTEM, todayISO } from "../lib/afterfix-core.js";

const clip = (s, n) => String(s ?? "").slice(0, n);

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const b = req.body || {};
  const f = {
    appliance: APP_LABEL[b.appliance] ? b.appliance : "other",
    city: clip(b.city, 60), problem: clip(b.problem, 800), work: clip(b.work, 800), worry: clip(b.worry, 300),
    paid: Math.max(0, Math.min(Number(b.paid) || 0, 1e6)),
    service_date: /^\d{4}-\d{2}-\d{2}$/.test(b.service_date || "") ? b.service_date : todayISO(),
    warranty_days: Math.max(0, Math.min(Number(b.warranty_days) || 0, 3650)),
    home: Array.isArray(b.home) ? b.home.slice(0, 10).map((h) => ({ appliance: clip(h.appliance, 30), months_since_service: Number(h.months_since_service) || 0 })) : [],
  };
  const state = {}, trace = ["Assistant started. It decides which tools to use."];
  const tools = [
    { name: "price_reference", description: "Look up indicative public price-guide ranges in INR for the items in the job. Pass the appliance code and the customer's description of work done.",
      schema: { type: "object", properties: { appliance: { type: "string", enum: Object.keys(APP_LABEL) }, work_text: { type: "string" } }, required: ["appliance", "work_text"] },
      execute: (i) => { const r = price_reference(i); trace.push("→ price_reference(" + i.appliance + ") → " + (r.matched_items.map((m) => m.item).join(", ") || "no match")); state.price = r; return r; } },
    { name: "warranty_card", description: "Compute the warranty expiry date, days left and how to claim.",
      schema: { type: "object", properties: { service_date: { type: "string" }, warranty_days: { type: "number" } }, required: ["service_date", "warranty_days"] },
      execute: (i) => { const r = warranty_card(i); trace.push("→ warranty_card(" + i.warranty_days + " days) → expires " + r.expires_on); state.warranty = r; return r; } },
    { name: "home_care_due", description: "Given the customer's appliances and months since last service, return what is due in the next 90 days and what needs nothing.",
      schema: { type: "object", properties: { home: { type: "array", items: { type: "object", properties: { appliance: { type: "string" }, months_since_service: { type: "number" } } } } }, required: ["home"] },
      execute: (i) => { const r = home_care_due(i); trace.push("→ home_care_due(" + (i.home || []).length + " appliances) → " + r.due_in_90_days.length + " due, " + r.nothing_needed_for.length + " need nothing"); state.plan = r; return r; } },
  ];
  const user = `Today: ${todayISO()}\nCustomer's job:\n${JSON.stringify({ appliance: f.appliance, appliance_label: APP_LABEL[f.appliance], city: f.city, problem_before: f.problem, work_done: f.work, amount_paid_inr: f.paid, service_date: f.service_date, warranty_days: f.warranty_days, worry: f.worry })}\nCustomer's home appliances (months since last service, -1 = unknown): ${JSON.stringify(f.home)}`;
  try {
    const { text } = await runAgent({ system: SYSTEM, user, tools });
    trace.push("Assistant finished.");
    res.status(200).json({ report: parseJSON(text || ""), text, state, trace });
  } catch (e) {
    res.status(e.status === 503 ? 503 : 502).json({ error: e.message, trace });
  }
}
