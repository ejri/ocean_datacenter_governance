/**
 * Regulatory frameworks governing thermal discharge on the West Coast.
 * All citations verified against primary legal sources.
 */

const REGULATIONS = [
  {
    id: "epa-region10",
    jurisdiction: "US Federal (EPA Region 10)",
    law: "Clean Water Act / EPA Region 10 Temperature Guidance",
    citation: "EPA 910-B-03-002 (2003)",
    keyProvision:
      "7-DADMax criteria: Spawning 13°C, Rearing 16°C, Migration 18°C. Incremental limit: 0.3°C above ambient when waters are at or near criteria.",
    enforceability: "Binding via state WQS adoption",
    gap: "Not written for sealed underwater heat exchange — ambiguity on whether passive heat transfer = 'discharge'",
  },
  {
    id: "cwa-316a",
    jurisdiction: "US Federal",
    law: "Clean Water Act §316(a)",
    citation: "33 U.S.C. §1326(a); 40 C.F.R. §§125.70–125.73",
    keyProvision:
      "Thermal variance from NPDES limits if discharger proves protection of 'balanced, indigenous population.' Requires Type 1/2/3 biological demonstration.",
    enforceability: "Legally binding; variance must be renewed every 5 years",
    gap: "Designed for power plants with intake/outfall; applicability to sealed capsules unclear",
  },
  {
    id: "cwa-316b",
    jurisdiction: "US Federal",
    law: "Clean Water Act §316(b)",
    citation: "40 C.F.R. §§125.90–125.99",
    keyProvision:
      "Best Technology Available for cooling water intake structures withdrawing >2M gal/day. Impingement mortality standards, entrainment reduction requirements.",
    enforceability: "Legally binding via NPDES permit conditions",
    gap: "May not apply if data center uses no active water intake (sealed system)",
  },
  {
    id: "ccme-marine",
    jurisdiction: "Canada (Federal/Provincial)",
    law: "CCME Marine Temperature Guideline",
    citation: "CCME CWQG (Temperature – Marine)",
    keyProvision:
      "Human activities must not cause changes exceeding ±1°C at any time, location, or depth. Max rate of change: 0.5°C/hour.",
    enforceability: "Advisory; informs provincial permit conditions",
    gap: "No enforcement mechanism specific to underwater infrastructure",
  },
  {
    id: "fisheries-act",
    jurisdiction: "Canada (Federal)",
    law: "Fisheries Act §36(3)",
    citation: "RSC 1985, c F-14, §§34–36",
    keyProvision:
      "ABSOLUTE PROHIBITION on depositing deleterious substances (incl. heated water §34(1)) in waters frequented by fish. No thermal variance mechanism. Penalties: $6M first offense.",
    enforceability: "Legally binding; criminal/regulatory offense",
    gap: "No regulation currently authorizes thermal discharge from data centers",
  },
  {
    id: "wa-wac",
    jurisdiction: "Washington State",
    law: "WAC 173-201A",
    citation: "WAC 173-201A-200",
    keyProvision:
      "Marine 7-DADMax: 13°C (extraordinary) to 22°C (fair). Cumulative human-caused warming: max 0.3°C when at/above criteria. Plume must not entrain fish >2s at >33°C.",
    enforceability: "Legally binding state water quality standard",
    gap: "Classification of sealed underwater capsule as point source unclear",
  },
  {
    id: "ca-thermal",
    jurisdiction: "California",
    law: "CA Thermal Plan (Resolution 75-89)",
    citation: "SWRCB Resolution No. 75-89",
    keyProvision:
      "Enclosed bays (incl. SF Bay): thermal discharge >4°F (2.2°C) above natural PROHIBITED. Coastal ocean: ≤4°F at shoreline, substrate, and surface >1,000 ft.",
    enforceability: "Legally binding via NPDES/WDR permit conditions",
    gap: "Enforcement challenge for novel underwater tech; BCDC jurisdiction adds layer",
  },
];

export default REGULATIONS;
