You are labelling public customer feedback about Urban Company (Indian home-services app) for a product
discovery study. Goal metric: % of customers who complete another booking within 90 days of a completed booking.
Return ONLY a JSON object for the review, with these keys and codes:

cat   : CL cleaning & pest | AP appliance repair & AC | RP plumbing/electrical/carpentry | BE salon/spa/massage |
        PA painting | IH InstaHelp / insta maid | NV Native product (RO, lock) | GEN not specified |
        PRT written by a service partner (exclude) | OOS not about UC India (exclude)
sent  : P positive | M mixed | N negative
ret   : Y says/implies they keep booking | N says they will stop / already stopped | U unclear
user  : R describes self as repeat/regular/long-time user | F first or only booking | U unclear
theme : the ONE primary reason the review gives, from:
        REL booking reliability (cancel/no-show/reschedule) | SUP support unreachable (bot, no human) | PRC price/fees/surge |
        QLT workmanship/competence | UPS upselling/over-diagnosis | WAR fix didn't last / warranty friction |
        SCOPE unclear what is included | PKG prepaid pack unusable | DMG damage/safety/theft | APP app bugs/UX |
        PRO can't get the same professional again | OFF went to local/direct provider | CMP switched to competitor app |
        NEED need-driven/backup use | ROUT planned/recurring use | TRU trust/peace of mind | CNV convenience |
        GOOD good professional/job (generic praise) | OTH other
alt   : 1 if the review shows an alternative to UC (local technician, direct contact, competitor app, "used once"), else 0
Rules: label what the customer says, not what you infer about UC. If two reasons, pick the one the customer
says decided their behaviour. Reviews may be Hindi/Hinglish: label them the same way.
