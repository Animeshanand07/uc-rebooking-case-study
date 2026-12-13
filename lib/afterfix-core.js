// Shared AfterFix data and tools (extracted from afterfix/index.html).
const SOURCES = {
  ITV: {name:"India TV News, AC service cost guide (Mar 2026)", url:"https://www.indiatvnews.com/technology/news/ac-service-cost-in-india-how-much-should-you-pay-for-cleaning-gas-filling-and-repairs-2026-03-14-1033754"},
  NB:  {name:"NoBroker appliance services price list, Bengaluru", url:"https://www.nobroker.in/appliance-services-in-bangalore"},
  MB:  {name:"Mannubhai, RO repair cost in India", url:"https://www.mannubhai.com/blog/ro-repair-cost-india"},
  NBG: {name:"NoBroker geyser repair estimate price list, Mumbai", url:"https://www.nobroker.in/appliance-services/geyser/repair/activa/mumbai"},
  NBM: {name:"NoBroker blog, microwave not heating: repair costs (Jul 2025)", url:"https://www.nobroker.in/blog/microwave-not-heating"}
};
const PRICES = [
  // appliance, item, keywords, low, high, src
  ["ac_split","Basic service",["service","basic","wet","servicing"],500,1000,"ITV"],
  ["ac_split","Deep / jet cleaning (indoor + outdoor)",["jet","deep","foam","clean"],900,1500,"ITV"],
  ["ac_split","Gas refill (R22)",["r22"],1800,2500,"ITV"],
  ["ac_split","Gas refill (R410A)",["r410"],2500,3500,"ITV"],
  ["ac_split","Gas refill (R32)",["r32"],2500,3800,"ITV"],
  ["ac_split","Gas refill (type not known)",["gas","refill","refrigerant","top up","top-up"],2000,3500,"ITV"],
  ["ac_split","Drain pipe cleaning",["drain","pipe","leak","dripping"],200,500,"ITV"],
  ["ac_split","Filter replacement",["filter"],500,1200,"ITV"],
  ["ac_split","Capacitor replacement",["capacitor"],300,900,"ITV"],
  ["ac_split","PCB repair",["pcb","board"],2000,5000,"ITV"],
  ["ac_split","Fan motor replacement",["fan motor","motor","fan"],1500,3000,"ITV"],
  ["ac_split","Compressor repair",["compressor"],5000,12000,"ITV"],
  ["ac_window","Basic service",["service","basic","servicing"],400,700,"ITV"],
  ["ac_window","Deep cleaning",["deep","jet","clean"],700,1500,"ITV"],
  ["ac_window","Gas refill",["gas","refill","r22","r32","r410"],1800,3000,"ITV"],
  ["ac_window","Capacitor replacement",["capacitor"],300,900,"ITV"],
  ["ac_window","PCB repair",["pcb","board"],2000,5000,"ITV"],
  ["ac_window","Compressor repair",["compressor"],5000,12000,"ITV"],
  ["washing_machine","Check-up / visit",["check","visit","inspection"],99,199,"NB"],
  ["washing_machine","Descaling",["descal"],200,799,"NB"],
  ["washing_machine","Heater",["heater"],750,750,"NB"],
  ["washing_machine","Wash motor",["wash motor"],1700,1700,"NB"],
  ["washing_machine","Spin motor",["spin"],1850,1850,"NB"],
  ["washing_machine","Gear box",["gear"],1500,1500,"NB"],
  ["washing_machine","PCB repair",["pcb","board"],2600,2600,"NB"],
  ["washing_machine","Direct drive motor",["direct drive","bldc","motor"],3900,4000,"NB"],
  ["refrigerator","Check-up / visit",["check","visit","inspection"],99,193,"NB"],
  ["refrigerator","Gas charge",["gas","refill","charge"],1400,2250,"NB"],
  ["refrigerator","Thermostat",["thermostat"],690,780,"NB"],
  ["refrigerator","Fan motor",["fan"],950,1700,"NB"],
  ["refrigerator","Condenser coil",["condenser","coil"],1000,1300,"NB"],
  ["refrigerator","Door gasket",["gasket","door seal","rubber"],1650,2100,"NB"],
  ["refrigerator","Compressor (with relay, OLP, capacitor)",["compressor"],3200,6450,"NB"],
  ["refrigerator","Inverter compressor",["inverter"],6400,7400,"NB"],
  ["ro","Technician visit",["visit","check","inspection"],300,600,"MB"],
  ["ro","Regular service",["service","servicing"],1259,1459,"NB"],
  ["ro","Membrane",["membrane"],877,3500,"NB/MB"],
  ["ro","Sediment / pre-filter",["sediment","pre filter","pre-filter","prefilter"],250,800,"NB/MB"],
  ["ro","Full filter set (sediment, carbon, post-carbon)",["filter set","all filters","carbon","filters"],1500,2500,"MB"],
  ["ro","Booster pump",["pump","booster"],1200,2800,"MB"],
  ["ro","Solenoid valve",["solenoid","sv"],600,1400,"MB"],
  ["ro","UV lamp",["uv"],276,276,"NB"],
  ["ro","Control board",["board","smps","pcb"],1500,4500,"MB"],
  ["geyser","Check-up / visit",["check","visit"],207,207,"NB"],
  ["geyser","Servicing / descaling",["service","descal","servicing"],513,594,"NB"],
  ["geyser","Installation",["install"],387,414,"NB"],
  ["geyser","Heating element / coil (size and brand not known)",["element","coil","heating rod"],675,1950,"NBG"],
  ["geyser","Thermostat",["thermostat"],300,900,"NBG"],
  ["geyser","PCB repair",["pcb","board"],775,850,"NBG"],
  ["geyser","Water leakage fix",["leak"],249,299,"NBG"],
  ["geyser","Safety / pressure valve",["valve"],300,450,"NBG"],
  ["microwave","Magnetron",["magnetron"],1500,2800,"NB/NBM"],
  ["microwave","High-voltage diode",["diode"],350,1200,"NB/NBM"],
  ["microwave","Door switch / latch",["door switch","latch"],375,1200,"NB/NBM"],
  ["microwave","Fuse / thermal fuse",["fuse"],300,1200,"NB/NBM"],
  ["microwave","General repair, part not named (inspection + minor fixes)",["__general__"],500,1500,"NBM"],
  ["microwave","HV transformer",["transformer"],1700,1700,"NB"],
  ["microwave","HV capacitor",["capacitor"],625,625,"NB"],
  ["microwave","PCB repair",["pcb","board"],1400,2300,"NB"],
  ["microwave","Turntable motor",["turntable"],650,650,"NB"],
  ["microwave","Keypad repair",["keypad"],1450,1450,"NB"]
];
// Typical care intervals (general guidance; owner's manual wins)
const CARE = {
  ac_split:{label:"Split AC",months:6,what:"Routine service (filter, coil, drain check)",diy:"Rinse the indoor filters every 2 to 3 weeks in summer",seasonal:"before summer"},
  ac_window:{label:"Window AC",months:6,what:"Routine service",diy:"Rinse the front filter every 2 to 3 weeks in summer",seasonal:"before summer"},
  ro:{label:"Water purifier (RO/UV)",months:6,what:"Filter check and service (membrane only if output TDS rises or flow drops)",diy:"Note the water taste and flow; a TDS pen is cheap"},
  geyser:{label:"Geyser",months:12,what:"Descaling and anode check, mainly in hard-water areas",diy:"Look for rust-coloured water or rumbling sounds"},
  washing_machine:{label:"Washing machine",months:0,what:"No routine technician visit needed",diy:"Run an empty hot drum-clean cycle monthly and clean the filter"},
  refrigerator:{label:"Refrigerator",months:0,what:"No routine technician visit needed",diy:"Wipe the door gasket and dust the back coils every few months"},
  microwave:{label:"Microwave",months:0,what:"No routine technician visit needed",diy:"Keep the waveguide cover clean"}
};
const APP_LABEL = {ac_split:"Split AC",ac_window:"Window AC",washing_machine:"Washing machine",refrigerator:"Refrigerator",ro:"Water purifier (RO/UV)",geyser:"Geyser",microwave:"Microwave",other:"Other home repair"};

const inr = n => "₹" + Math.round(n).toLocaleString("en-IN");
const addDays = (d, n) => { const x=new Date(d); x.setDate(x.getDate()+n); return x; };
const fmt = d => d.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
const todayISO = () => new Date().toISOString().slice(0,10);
function price_reference({appliance, work_text}){
  const t=(work_text||"").toLowerCase();
  let rows = PRICES.filter(r=>r[0]===appliance);
  let hits = rows.filter(r=>r[2].some(k=>t.includes(k)));
  // no named part matched: fall back to a general repair range where the guides give one
  let general=false;
  if(!hits.length){ const g=rows.filter(r=>r[2].includes("__general__")); if(g.length){ hits=g; general=true; } }
  // prefer the specific gas type over the generic gas row
  if(hits.some(r=>/R22|R410A|R32/.test(r[1]))) hits = hits.filter(r=>r[1]!=="Gas refill (type not known)");
  const items = hits.map(r=>({item:r[1],low:r[3],high:r[4],source:r[5].split("/").map(s=>SOURCES[s].name).join(" + ")}));
  const low = items.reduce((a,b)=>a+b.low,0), high = items.reduce((a,b)=>a+b.high,0);
  return {matched_items:items, combined_low:low, combined_high:high, general, note: general? "No specific part was named, so this is the general repair range from the guide. Ask which part was replaced for a sharper check." : items.length? "Indicative public price-guide ranges; city, brand and model change the real figure. Visit fees may be extra or waived." : "No matching item in the reference table for this appliance."};
}
function warranty_card({service_date, warranty_days}){
  const d = service_date? new Date(service_date) : new Date();
  const days = Number(warranty_days)||0;
  const exp = addDays(d, days);
  const left = Math.ceil((exp - new Date())/86400000);
  return {service_date:fmt(d), warranty_days:days, expires_on:fmt(exp), days_left:Math.max(left,0), status: days===0? "no warranty stated" : left<0? "expired" : left<=7? "ending soon" : "active",
    expired_days_ago: (days>0 && left<0)? -left : 0,
    how_to_claim: (days>0 && left<0)? "This warranty has ended, so a repeat problem would usually be a new paid job. You can still ask through the help section of the booking whether they will check it, and mention the earlier repair and date."
      : days===0? "No warranty was stated. Ask the provider through the booking's help section whether this job carries one."
      : "Raise it from the booking in the app you used, under the help or warranty section, before the expiry date. Describe the symptom and when it started. Keep the replaced part's name and the amount paid noted down."};
}
function home_care_due({home}){
  const due=[], fine=[];
  (home||[]).forEach(h=>{
    const c=CARE[h.appliance]; if(!c) return;
    if(!c.months){ fine.push({appliance:c.label, reason:c.what, diy:c.diy}); return; }
    const since = h.months_since_service<0 ? c.months : h.months_since_service;
    const dueIn = c.months - since; // months from today
    if(dueIn <= 3) due.push({appliance:c.label, what:c.what, when: dueIn<=0? "due now" : `in about ${dueIn} month${dueIn>1?"s":""}`, diy:c.diy, seasonal:c.seasonal||null});
    else fine.push({appliance:c.label, reason:`Not due for about ${dueIn} months`, diy:c.diy});
  });
  return {due_in_90_days:due, nothing_needed_for:fine, rule:"Typical intervals from general maintenance guidance; the owner's manual wins. Only items due within 90 days are listed as due."};
}

const SYSTEM = `You are AfterFix, a calm, honest after-service companion for Indian households. The customer just had a home repair or appliance service.
Goals: help them feel confident the job was right and the price fair, know their warranty, know what to watch for, and know what their home actually needs in the next 90 days.
Rules:
- Use the tools for facts: call price_reference for price judgement, warranty_card for dates, home_care_due if the customer listed appliances. Never invent prices or dates. If price_reference returns no matched items, do not say whether the amount is typical, fair, high or low.
- Never recommend booking a service the tools don't show as due. If nothing is due, say so plainly. Do not upsell.
- Don't name or blame any company. Don't claim the technician cheated; say what to ask instead.
- Plain English, short sentences, no jargon without a gloss. Indian context (₹, metros).
- You cannot book, message anyone, or act on any account. Don't offer to.
- Safety: never suggest opening or repairing an appliance yourself. The watch list must include: if you smell gas or burning, see sparks, or a switch keeps tripping, switch the appliance off at the plug or MCB and call a professional.
Return ONLY a JSON object, no prose around it, with keys:
{"explanation":[2-4 short paragraphs on what was likely done and why it fixes the problem, and whether the listed work fits the symptom],
"price_verdict":"1-2 sentences using the tool ranges; if price_reference matched no items, write exactly: No price guide for this job.",
"warranty_symptoms":["3-5 specific signs the fix failed, for this appliance"],
"watch_list":["4-6 concrete checks for days 1-7, each with when to do it"],
"care_note":"one sentence on the 90-day plan, or empty string",
"questions":["2-4 polite questions to ask the provider if something seems off"]}`;
export { SOURCES, PRICES, CARE, APP_LABEL, price_reference, warranty_card, home_care_due, SYSTEM, todayISO };
