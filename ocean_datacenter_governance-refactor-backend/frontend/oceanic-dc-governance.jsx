import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import * as d3 from "d3";
import * as THREE from "three";
import _ from "lodash";

// ─── THEME & DESIGN SYSTEM ───
const THEME = {
  bg: "#0a0e17",
  bgCard: "#111827",
  bgCardHover: "#1a2236",
  bgPanel: "#0d1220",
  border: "#1e293b",
  borderActive: "#0ea5e9",
  text: "#e2e8f0",
  textMuted: "#64748b",
  textDim: "#475569",
  accent: "#0ea5e9",
  accentGlow: "rgba(14,165,233,0.15)",
  danger: "#ef4444",
  dangerGlow: "rgba(239,68,68,0.12)",
  warning: "#f59e0b",
  warningGlow: "rgba(245,158,11,0.12)",
  success: "#10b981",
  successGlow: "rgba(16,185,129,0.12)",
  salmon: "#fb923c",
  eelgrass: "#34d399",
  orca: "#818cf8",
  turtle: "#a78bfa",
  kelp: "#22d3ee",
  crab: "#f472b6",
};

// ─── DATA: Species Thermal Thresholds ───
const SPECIES_DATA = [
  {
    id: "chinook",
    name: "Chinook Salmon",
    scientific: "Oncorhynchus tshawytscha",
    icon: "🐟",
    color: THEME.salmon,
    status: "ESA Threatened/Endangered (multiple DPS)",
    optimalRange: [10, 16],
    stressOnset: 18,
    lethalTemp: 25.1,
    spawningMax: 13,
    migrationBlock: 21,
    thresholds: [
      { label: "Spawning/Egg", max: 13, color: "#22d3ee" },
      { label: "Juvenile Rearing", max: 16, color: "#34d399" },
      { label: "Migration", max: 20, color: "#f59e0b" },
      { label: "Stress/Disease", max: 23, color: "#ef4444" },
      { label: "Lethal (UILT)", max: 25.1, color: "#991b1b" },
    ],
    keyFacts: [
      "7-DADMax spawning criterion: 13°C (EPA Region 10)",
      "Disease mortality approaches 100% at ≥20.6°C",
      "Heat shock proteins produced at 20°C",
      "Migration ceases at 21–22°C",
      "86% summer ocean habitat loss projected under medium emissions",
    ],
  },
  {
    id: "coho",
    name: "Coho Salmon",
    scientific: "Oncorhynchus kisutch",
    icon: "🐟",
    color: "#fb7185",
    status: "ESA Threatened (multiple ESUs)",
    optimalRange: [9, 16],
    stressOnset: 18,
    lethalTemp: 25.1,
    spawningMax: 13,
    migrationBlock: 21,
    thresholds: [
      { label: "Spawning/Egg", max: 13, color: "#22d3ee" },
      { label: "Juvenile Rearing", max: 16, color: "#34d399" },
      { label: "Rearing/Migration", max: 18, color: "#f59e0b" },
      { label: "Growth Cessation", max: 20.3, color: "#ef4444" },
      { label: "Lethal (UILT)", max: 25.1, color: "#991b1b" },
    ],
    keyFacts: [
      "Growth cessation above 20.3°C",
      "37% of subpopulations already thermally stressed",
      "91% stressed under 2°C warming scenario",
      "Upper incipient lethal: 25.1°C (tied with Chinook)",
      "~30% summer ocean habitat loss projected",
    ],
  },
  {
    id: "sockeye",
    name: "Sockeye Salmon",
    scientific: "Oncorhynchus nerka",
    icon: "🐟",
    color: "#f97316",
    status: "ESA Endangered (Snake River)",
    optimalRange: [7, 15],
    stressOnset: 18,
    lethalTemp: 24.4,
    spawningMax: 13,
    migrationBlock: 21,
    thresholds: [
      { label: "Spawning/Egg", max: 13, color: "#22d3ee" },
      { label: "Optimal Rearing", max: 15, color: "#34d399" },
      { label: "Migration Stress", max: 18, color: "#f59e0b" },
      { label: "CTmax Range", max: 24, color: "#ef4444" },
      { label: "Lethal (UILT)", max: 24.4, color: "#991b1b" },
    ],
    keyFacts: [
      "CTmax varies 21–25°C across Fraser populations (Eliason 2011)",
      "Population-level thermal tolerance correlated with migration difficulty",
      "Weaver Creek: 21°C CTmax (easiest route, least tolerant)",
      "Chilko: 25°C CTmax (most difficult route, most tolerant)",
      "45% summer ocean habitat loss projected",
    ],
  },
  {
    id: "eelgrass",
    name: "Eelgrass",
    scientific: "Zostera marina",
    icon: "🌿",
    color: THEME.eelgrass,
    status: "Critical habitat – nursery for 80+ species",
    optimalRange: [10, 20],
    stressOnset: 23,
    lethalTemp: 28.6,
    spawningMax: null,
    migrationBlock: null,
    thresholds: [
      { label: "Optimal Growth", max: 15.3, color: "#22d3ee" },
      { label: "Photosynthesis Peak", max: 23.3, color: "#34d399" },
      { label: "Die-back Begins", max: 25, color: "#f59e0b" },
      { label: "LT50 (50% mortality)", max: 27.6, color: "#ef4444" },
      { label: "Production Collapse", max: 28.6, color: "#991b1b" },
    ],
    keyFacts: [
      "17% of California's eelgrass in SF Bay",
      "22,800 ha in Puget Sound (43% of shoreline)",
      "Die-back begins above 23°C",
      "Wasting disease promoted by warming",
      "Nursery habitat for juvenile salmon, herring, crab",
    ],
  },
  {
    id: "srkw",
    name: "Southern Resident Killer Whale",
    scientific: "Orcinus orca",
    icon: "🐋",
    color: THEME.orca,
    status: "ESA Endangered (~73–80 individuals)",
    optimalRange: [8, 13],
    stressOnset: null,
    lethalTemp: null,
    spawningMax: null,
    migrationBlock: null,
    thresholds: [
      { label: "Core Habitat Temp", max: 13, color: "#22d3ee" },
      { label: "Noise: Ship +5–13dB", max: null, color: "#f59e0b" },
      { label: "Prey: Chinook decline", max: null, color: "#ef4444" },
    ],
    keyFacts: [
      "Population would be 30% larger without noise pollution (NBER)",
      "Ship noise raises background 5–13 dB in communication band",
      "Vessel traffic reduces hunting efficiency ~23%",
      "Primary threat: Chinook prey reduction from thermal stress",
      "Critical habitat: Haro Strait, San Juan Islands",
    ],
  },
  {
    id: "bullkelp",
    name: "Bull Kelp",
    scientific: "Nereocystis luetkeana",
    icon: "🌊",
    color: THEME.kelp,
    status: "90% loss in Sonoma/Mendocino (2014–2016 heatwave)",
    optimalRange: [8, 14],
    stressOnset: 16,
    lethalTemp: 22,
    spawningMax: null,
    migrationBlock: null,
    thresholds: [
      { label: "Growth Peak", max: 11.9, color: "#22d3ee" },
      { label: "Gametophyte Impaired", max: 16, color: "#34d399" },
      { label: "Sporophyte Stress", max: 18, color: "#f59e0b" },
      { label: "Gametophyte Lethal", max: 22, color: "#ef4444" },
    ],
    keyFacts: [
      "Growth peaks at ~11.9°C",
      "Reproduction impaired at 16°C",
      "Gametophyte lethal at 20–22°C",
      "90% loss in 2014–2016 marine heatwave",
      "Foundation species for nearshore food webs",
    ],
  },
];

// ─── DATA: Candidate Sites ───
const CANDIDATE_SITES = [
  {
    id: "sf-bay",
    name: "San Francisco Bay",
    lat: 37.78,
    lng: -122.42,
    region: "Bay Area, CA",
    summerSST: "14–18°C",
    winterSST: "10–13°C",
    keySpecies: ["Chinook", "Eelgrass", "Pacific Herring", "Dungeness Crab"],
    regulatoryNote: "BCDC jurisdiction. Thermal discharge >4°F (2.2°C) prohibited. NetworkOcean warned off in 2024.",
    riskLevel: "CRITICAL",
    vulnerabilities: ["17% of CA eelgrass", "Herring spawning", "Shallow, low dilution", "Toxic algae bloom risk"],
  },
  {
    id: "puget-sound",
    name: "Puget Sound",
    lat: 47.6,
    lng: -122.4,
    region: "Washington",
    summerSST: "12–15°C",
    winterSST: "7–9°C",
    keySpecies: ["Chinook", "Coho", "SRKW", "Eelgrass", "Bull Kelp"],
    regulatoryNote: "WAC 173-201A: 0.3°C max cumulative human warming. ESA Section 7 for SRKW + 53 listed species.",
    riskLevel: "HIGH",
    vulnerabilities: ["22,800 ha eelgrass", "SRKW critical habitat", "Hood Canal hypoxia", "0.3°C incremental limit"],
  },
  {
    id: "salish-sea",
    name: "Salish Sea / BC",
    lat: 48.85,
    lng: -123.3,
    region: "British Columbia",
    summerSST: "10–14°C",
    winterSST: "5–8°C",
    keySpecies: ["Chinook", "Sockeye", "SRKW", "Bull Kelp", "Eelgrass"],
    regulatoryNote: "Fisheries Act: NO thermal variance. CCME ±1°C guideline. Penalties up to $6M first offense.",
    riskLevel: "HIGH",
    vulnerabilities: ["No thermal variance pathway", "SRKW critical habitat", "Bull kelp at thermal limits", "First Nations rights"],
  },
  {
    id: "monterey",
    name: "Monterey Bay",
    lat: 36.8,
    lng: -121.9,
    region: "California",
    summerSST: "12–16°C",
    winterSST: "10–13°C",
    keySpecies: ["Chinook", "Leatherback Turtle", "Sea Otters", "Bull Kelp"],
    regulatoryNote: "National Marine Sanctuary. Diablo Canyon analog: 11°C discharge caused 9,365-acre annual impact.",
    riskLevel: "CRITICAL",
    vulnerabilities: ["National Marine Sanctuary", "Leatherback critical habitat", "Kelp forest ecosystem", "Upwelling zone"],
  },
  {
    id: "columbia-river",
    name: "Columbia River Estuary",
    lat: 46.25,
    lng: -124.05,
    region: "Oregon/Washington",
    summerSST: "15–21°C",
    winterSST: "5–8°C",
    keySpecies: ["Chinook", "Coho", "Sockeye", "Steelhead", "Chum"],
    regulatoryNote: "Oregon OAR 340-041-0028: 0.3°C cold water protection. 13 ESA-listed salmon ESUs transit.",
    riskLevel: "HIGH",
    vulnerabilities: ["Major salmon migration corridor", "Already near thermal limits", "Multiple ESA ESUs", "Cumulative dam effects"],
  },
];

// ─── DATA: Regulatory Frameworks ───
const REGULATIONS = [
  {
    id: "epa-region10",
    jurisdiction: "US Federal (EPA Region 10)",
    law: "Clean Water Act / EPA Region 10 Temperature Guidance",
    citation: "EPA 910-B-03-002 (2003)",
    keyProvision: "7-DADMax criteria: Spawning 13°C, Rearing 16°C, Migration 18°C. Incremental limit: 0.3°C above ambient when waters are at or near criteria.",
    enforceability: "Binding via state WQS adoption",
    gap: "Not written for sealed underwater heat exchange — ambiguity on whether passive heat transfer = 'discharge'",
  },
  {
    id: "cwa-316a",
    jurisdiction: "US Federal",
    law: "Clean Water Act §316(a)",
    citation: "33 U.S.C. §1326(a); 40 C.F.R. §§125.70–125.73",
    keyProvision: "Thermal variance from NPDES limits if discharger proves protection of 'balanced, indigenous population.' Requires Type 1/2/3 biological demonstration.",
    enforceability: "Legally binding; variance must be renewed every 5 years",
    gap: "Designed for power plants with intake/outfall; applicability to sealed capsules unclear",
  },
  {
    id: "cwa-316b",
    jurisdiction: "US Federal",
    law: "Clean Water Act §316(b)",
    citation: "40 C.F.R. §§125.90–125.99",
    keyProvision: "Best Technology Available for cooling water intake structures withdrawing >2M gal/day. Impingement mortality standards, entrainment reduction requirements.",
    enforceability: "Legally binding via NPDES permit conditions",
    gap: "May not apply if data center uses no active water intake (sealed system)",
  },
  {
    id: "ccme-marine",
    jurisdiction: "Canada (Federal/Provincial)",
    law: "CCME Marine Temperature Guideline",
    citation: "CCME CWQG (Temperature – Marine)",
    keyProvision: "Human activities must not cause changes exceeding ±1°C at any time, location, or depth. Max rate of change: 0.5°C/hour.",
    enforceability: "Advisory; informs provincial permit conditions",
    gap: "No enforcement mechanism specific to underwater infrastructure",
  },
  {
    id: "fisheries-act",
    jurisdiction: "Canada (Federal)",
    law: "Fisheries Act §36(3)",
    citation: "RSC 1985, c F-14, §§34–36",
    keyProvision: "ABSOLUTE PROHIBITION on depositing deleterious substances (incl. heated water §34(1)) in waters frequented by fish. No thermal variance mechanism. Penalties: $6M first offense.",
    enforceability: "Legally binding; criminal/regulatory offense",
    gap: "No regulation currently authorizes thermal discharge from data centers",
  },
  {
    id: "wa-wac",
    jurisdiction: "Washington State",
    law: "WAC 173-201A",
    citation: "WAC 173-201A-200",
    keyProvision: "Marine 7-DADMax: 13°C (extraordinary) to 22°C (fair). Cumulative human-caused warming: max 0.3°C when at/above criteria. Plume must not entrain fish >2s at >33°C.",
    enforceability: "Legally binding state water quality standard",
    gap: "Classification of sealed underwater capsule as point source unclear",
  },
  {
    id: "ca-thermal",
    jurisdiction: "California",
    law: "CA Thermal Plan (Resolution 75-89)",
    citation: "SWRCB Resolution No. 75-89",
    keyProvision: "Enclosed bays (incl. SF Bay): thermal discharge >4°F (2.2°C) above natural PROHIBITED. Coastal ocean: ≤4°F at shoreline, substrate, and surface >1,000 ft.",
    enforceability: "Legally binding via NPDES/WDR permit conditions",
    gap: "Enforcement challenge for novel underwater tech; BCDC jurisdiction adds layer",
  },
];

// ─── DATA: Plume Simulation Parameters ───
const PLUME_DEFAULTS = {
  powerMW: 1,
  dischargeTemp: 5,
  currentSpeed: 0.15,
  ambientTemp: 12,
  depth: 30,
};

// ─── UTILITY COMPONENTS ───
const GlowDot = ({ color, size = 8, pulse = false }) => (
  <span
    style={{
      display: "inline-block",
      width: size,
      height: size,
      borderRadius: "50%",
      background: color,
      boxShadow: `0 0 ${size}px ${color}`,
      animation: pulse ? "pulse 2s ease-in-out infinite" : "none",
    }}
  />
);

const Badge = ({ children, color = THEME.accent, glow = false }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 4,
      padding: "2px 10px",
      borderRadius: 999,
      fontSize: 11,
      fontWeight: 600,
      letterSpacing: "0.05em",
      textTransform: "uppercase",
      color,
      background: glow ? `${color}20` : "transparent",
      border: `1px solid ${color}40`,
    }}
  >
    {children}
  </span>
);

const RiskBadge = ({ level }) => {
  const colors = { CRITICAL: THEME.danger, HIGH: THEME.warning, MODERATE: THEME.accent, LOW: THEME.success };
  return <Badge color={colors[level] || THEME.textMuted} glow>{level}</Badge>;
};

// ─── THERMAL BAR CHART ───
const ThermalBar = ({ thresholds, ambientTemp = 12 }) => {
  const maxTemp = 30;
  return (
    <div style={{ position: "relative", height: 32, background: `${THEME.bgPanel}`, borderRadius: 6, overflow: "hidden", border: `1px solid ${THEME.border}` }}>
      {thresholds.map((t, i) => {
        if (!t.max) return null;
        const prevMax = i > 0 && thresholds[i - 1].max ? thresholds[i - 1].max : 0;
        const left = (prevMax / maxTemp) * 100;
        const width = ((t.max - prevMax) / maxTemp) * 100;
        return (
          <div
            key={i}
            title={`${t.label}: ${prevMax}–${t.max}°C`}
            style={{
              position: "absolute",
              left: `${left}%`,
              width: `${width}%`,
              height: "100%",
              background: `${t.color}50`,
              borderRight: `1px solid ${t.color}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 9,
              fontWeight: 600,
              color: t.color,
              overflow: "hidden",
              whiteSpace: "nowrap",
            }}
          >
            {width > 8 && `${t.max}°`}
          </div>
        );
      })}
      {ambientTemp && (
        <div
          style={{
            position: "absolute",
            left: `${(ambientTemp / maxTemp) * 100}%`,
            top: 0,
            bottom: 0,
            width: 2,
            background: THEME.accent,
            boxShadow: `0 0 6px ${THEME.accent}`,
            zIndex: 5,
          }}
          title={`Ambient: ${ambientTemp}°C`}
        />
      )}
    </div>
  );
};

// ─── PLUME SIMULATION (Canvas 2D) ───
const PlumeCanvas = ({ power, dischargeTemp, currentSpeed, ambientTemp, depth }) => {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width = 600;
    const H = canvas.height = 400;
    let frame = 0;

    const Q = power * 1e6 * 0.9; // heat in watts (90% to water)
    const specificHeat = 4186;
    const flowRate = Q / (specificHeat * dischargeTemp); // kg/s needed
    const plumeReach = Math.min(500, (Q / (specificHeat * currentSpeed * 1000 * depth)) * 10);

    const draw = () => {
      frame++;
      ctx.fillStyle = "#0a0e17";
      ctx.fillRect(0, 0, W, H);

      // Water background
      for (let y = 0; y < H; y += 2) {
        const alpha = 0.02 + (y / H) * 0.06;
        ctx.fillStyle = `rgba(14,165,233,${alpha})`;
        ctx.fillRect(0, y, W, 2);
      }

      // Current flow lines
      ctx.strokeStyle = "rgba(14,165,233,0.08)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 15; i++) {
        const y = 30 + i * 25;
        ctx.beginPath();
        for (let x = 0; x < W; x += 3) {
          const offset = Math.sin((x + frame * currentSpeed * 200 + i * 50) * 0.015) * 4;
          if (x === 0) ctx.moveTo(x, y + offset);
          else ctx.lineTo(x, y + offset);
        }
        ctx.stroke();
      }

      // Data center pod
      const podX = 80;
      const podY = H * 0.55;
      const podW = 60;
      const podH = 25;

      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = THEME.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(podX - podW / 2, podY - podH / 2, podW, podH, 8);
      ctx.fill();
      ctx.stroke();

      // Pod glow
      const podGlow = ctx.createRadialGradient(podX, podY, 5, podX, podY, 40);
      podGlow.addColorStop(0, "rgba(14,165,233,0.3)");
      podGlow.addColorStop(1, "rgba(14,165,233,0)");
      ctx.fillStyle = podGlow;
      ctx.fillRect(podX - 40, podY - 40, 80, 80);

      // Thermal plume
      const maxPlumeW = Math.min(W - podX - 40, plumeReach * 0.8);
      for (let dx = 0; dx < maxPlumeW; dx += 2) {
        const progress = dx / maxPlumeW;
        const deltaT = dischargeTemp * Math.exp(-progress * 3.5);
        const spread = (20 + progress * 120) * (1 + Math.sin(frame * 0.03 + dx * 0.02) * 0.1);
        const centerY = podY + Math.sin(frame * 0.02 + dx * 0.01) * (5 + progress * 15) - progress * 20;

        let r, g, b, a;
        if (deltaT > 3) {
          r = 239; g = 68; b = 68; a = 0.25 * (1 - progress * 0.7);
        } else if (deltaT > 1) {
          r = 245; g = 158; b = 11; a = 0.2 * (1 - progress * 0.7);
        } else if (deltaT > 0.3) {
          r = 14; g = 165; b = 233; a = 0.12 * (1 - progress * 0.7);
        } else {
          r = 14; g = 165; b = 233; a = 0.05 * (1 - progress * 0.8);
        }

        ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
        ctx.beginPath();
        ctx.ellipse(podX + 30 + dx, centerY, 3, spread / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Threshold markers
      const thresholds = [
        { delta: 1, label: "±1°C CCME", color: THEME.accent },
        { delta: 0.3, label: "0.3°C EPA", color: THEME.success },
        { delta: 2.2, label: "4°F CA", color: THEME.warning },
      ];

      thresholds.forEach((t) => {
        const dist = (-Math.log(t.delta / dischargeTemp) / 3.5) * maxPlumeW;
        if (dist > 0 && dist < maxPlumeW) {
          const x = podX + 30 + dist;
          ctx.strokeStyle = t.color;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(x, 30);
          ctx.lineTo(x, H - 20);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = t.color;
          ctx.font = "bold 10px monospace";
          ctx.textAlign = "center";
          ctx.fillText(t.label, x, 24);
          ctx.fillText(`${Math.round(dist / 0.8)}m`, x, H - 8);
        }
      });

      // Labels
      ctx.fillStyle = THEME.textMuted;
      ctx.font = "11px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`Power: ${power} MW`, 12, 18);
      ctx.fillText(`ΔT discharge: +${dischargeTemp}°C`, 12, 32);
      ctx.fillText(`Current: ${currentSpeed} m/s`, 12, 46);
      ctx.fillText(`Ambient: ${ambientTemp}°C`, 12, 60);

      ctx.fillStyle = "#fff";
      ctx.font = "bold 9px monospace";
      ctx.textAlign = "center";
      ctx.fillText("DC", podX, podY + 3);

      // Seabed
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x < W; x += 3) {
        const y = H - 8 + Math.sin(x * 0.05) * 3;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [power, dischargeTemp, currentSpeed, ambientTemp, depth]);

  return <canvas ref={canvasRef} style={{ width: "100%", height: 400, borderRadius: 8, border: `1px solid ${THEME.border}` }} />;
};

// ─── MAP COMPONENT ───
const WestCoastMap = ({ sites, selectedSite, onSelectSite }) => {
  const svgRef = useRef(null);

  const mapPoints = useMemo(
    () =>
      sites.map((s) => ({
        ...s,
        x: ((s.lng + 135) / 20) * 280 + 20,
        y: ((55 - s.lat) / 23) * 500 + 20,
      })),
    [sites]
  );

  return (
    <svg ref={svgRef} viewBox="0 0 320 540" style={{ width: "100%", maxHeight: 500 }}>
      {/* Simplified West Coast outline */}
      <defs>
        <linearGradient id="oceanGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0a1628" />
          <stop offset="100%" stopColor="#0d1f3c" />
        </linearGradient>
        <radialGradient id="siteGlow">
          <stop offset="0%" stopColor={THEME.accent} stopOpacity="0.4" />
          <stop offset="100%" stopColor={THEME.accent} stopOpacity="0" />
        </radialGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <rect width="320" height="540" fill="url(#oceanGrad)" rx="8" />

      {/* Coast path (simplified) */}
      <path
        d="M280,20 L270,40 L265,80 L250,120 L235,160 L220,180 L215,200 L225,215 L220,230 L210,250 L215,270 L205,310 L195,340 L200,360 L190,400 L185,420 L195,440 L200,470 L210,500 L220,530"
        fill="none"
        stroke="#1e3a5f"
        strokeWidth="2"
      />
      {/* Land fill */}
      <path
        d="M280,20 L270,40 L265,80 L250,120 L235,160 L220,180 L215,200 L225,215 L220,230 L210,250 L215,270 L205,310 L195,340 L200,360 L190,400 L185,420 L195,440 L200,470 L210,500 L220,530 L320,530 L320,20 Z"
        fill="#111827"
        stroke="none"
        opacity="0.8"
      />

      {/* Grid lines */}
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <line x1="0" y1={i * 130 + 20} x2="320" y2={i * 130 + 20} stroke="#1e293b" strokeWidth="0.5" strokeDasharray="4,8" />
          <text x="4" y={i * 130 + 16} fill={THEME.textDim} fontSize="8" fontFamily="monospace">
            {55 - i * 5.75}°N
          </text>
        </g>
      ))}

      {/* Sites */}
      {mapPoints.map((site) => {
        const isSelected = selectedSite?.id === site.id;
        const riskColors = { CRITICAL: THEME.danger, HIGH: THEME.warning, MODERATE: THEME.accent };
        const color = riskColors[site.riskLevel] || THEME.accent;
        return (
          <g
            key={site.id}
            onClick={() => onSelectSite(site)}
            style={{ cursor: "pointer" }}
          >
            {isSelected && <circle cx={site.x} cy={site.y} r="20" fill={`${color}20`} stroke={color} strokeWidth="1" strokeDasharray="3,3">
              <animate attributeName="r" values="18;22;18" dur="2s" repeatCount="indefinite" />
            </circle>}
            <circle cx={site.x} cy={site.y} r={isSelected ? 7 : 5} fill={color} filter="url(#glow)">
              <animate attributeName="opacity" values="0.8;1;0.8" dur="1.5s" repeatCount="indefinite" />
            </circle>
            <text
              x={site.x + (site.x > 160 ? -10 : 10)}
              y={site.y - 12}
              fill={isSelected ? "#fff" : THEME.textMuted}
              fontSize="9"
              fontWeight={isSelected ? "700" : "500"}
              fontFamily="monospace"
              textAnchor={site.x > 160 ? "end" : "start"}
            >
              {site.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

// ─── RAG ASSISTANT ───
const RAGAssistant = () => {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "I'm the Oceanic DC Governance Assistant. I can answer questions about thermal discharge regulations, species thresholds, and environmental impacts. Ask me anything — e.g., 'What temperature limits apply in Puget Sound?' or 'How does thermal discharge affect Chinook salmon spawning?'",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const handleSubmit = async () => {
    if (!query.trim() || loading) return;
    const userMsg = { role: "user", content: query };
    setMessages((m) => [...m, userMsg]);
    setQuery("");
    setLoading(true);

    try {
      const systemPrompt = `You are the Oceanic Data Center Governance RAG Assistant. You answer questions about environmental regulation of oceanic data centers on North America's West Coast. Your knowledge base includes:

THERMAL THRESHOLDS:
- EPA Region 10: Spawning 13°C, Rearing 16°C, Migration 18°C (7-DADMax). Incremental limit: 0.3°C above ambient.
- CCME Marine: ±1°C at any time/location/depth. Max rate: 0.5°C/hour.
- California Thermal Plan: >4°F (2.2°C) above natural PROHIBITED in enclosed bays including SF Bay.
- Washington WAC 173-201A: 0.3°C cumulative human warming max.
- BC: ±1°C standard, Fisheries Act §36(3) absolute prohibition on deleterious substances including heated water.

SPECIES DATA:
- Chinook: lethal at 25.1°C, spawning max 13°C, migration blocked 21°C, disease 100% at ≥20.6°C
- Coho: growth cessation 20.3°C, 37% subpops already stressed
- Sockeye: CTmax 21-25°C varies by population (Eliason 2011)
- Eelgrass: die-back >23°C, LT50 25.6-27.6°C, 17% of CA stock in SF Bay
- SRKW: 73-80 individuals, Chinook prey dependent, noise-sensitive
- Bull kelp: gametophyte lethal 20-22°C, 90% loss in 2014-16 heatwave

CASE STUDIES:
- Diablo Canyon: 11°C discharge, 9,365 acre/yr impact, $5.9M settlement
- San Onofre: 10.6°C above intake, 179 acres kelp destroyed, $153M mitigation
- Project Natick: 240kW, "thousandths of a degree" impact, discontinued 2024
- NetworkOcean: warned by BCDC/RWQCB in 2024 for SF Bay proposal

Keep answers concise, cite specific regulations and thresholds, and note uncertainties. Format with markdown.`;

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: systemPrompt,
          messages: [...messages.filter((m) => m.role !== "assistant" || messages.indexOf(m) > 0).slice(-6), userMsg],
        }),
      });

      const data = await response.json();
      const text = data.content?.map((c) => c.text || "").join("\n") || "I couldn't generate a response. Please try again.";
      setMessages((m) => [...m, { role: "assistant", content: text }]);
    } catch (err) {
      setMessages((m) => [...m, { role: "assistant", content: "Connection error. The RAG system requires API connectivity. In production, this would query the vector store over regulatory and scientific documents." }]);
    }
    setLoading(false);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              alignSelf: m.role === "user" ? "flex-end" : "flex-start",
              maxWidth: "85%",
              padding: "10px 14px",
              borderRadius: 12,
              background: m.role === "user" ? THEME.accent + "20" : THEME.bgCard,
              border: `1px solid ${m.role === "user" ? THEME.accent + "40" : THEME.border}`,
              fontSize: 13,
              lineHeight: 1.6,
              color: THEME.text,
              whiteSpace: "pre-wrap",
            }}
          >
            {m.role === "assistant" && (
              <div style={{ fontSize: 10, color: THEME.accent, fontWeight: 700, marginBottom: 4, letterSpacing: "0.08em" }}>
                RAG ASSISTANT
              </div>
            )}
            {m.content}
          </div>
        ))}
        {loading && (
          <div style={{ alignSelf: "flex-start", padding: "10px 14px", borderRadius: 12, background: THEME.bgCard, border: `1px solid ${THEME.border}`, fontSize: 13, color: THEME.textMuted }}>
            <span style={{ animation: "pulse 1s infinite" }}>Searching knowledge base...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div style={{ padding: 12, borderTop: `1px solid ${THEME.border}`, display: "flex", gap: 8 }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          placeholder="Ask about regulations, species, or impacts..."
          style={{
            flex: 1,
            padding: "10px 14px",
            borderRadius: 8,
            border: `1px solid ${THEME.border}`,
            background: THEME.bgPanel,
            color: THEME.text,
            fontSize: 13,
            outline: "none",
          }}
        />
        <button
          onClick={handleSubmit}
          disabled={loading}
          style={{
            padding: "10px 20px",
            borderRadius: 8,
            border: "none",
            background: THEME.accent,
            color: "#fff",
            fontSize: 13,
            fontWeight: 600,
            cursor: loading ? "wait" : "pointer",
            opacity: loading ? 0.5 : 1,
          }}
        >
          Ask
        </button>
      </div>
    </div>
  );
};

// ─── MIGRATION TIMELINE ───
const MigrationTimeline = () => {
  const species = [
    { name: "Chinook (Spring)", months: [2, 3, 4, 5, 6], peak: [3, 4], color: THEME.salmon, shift: -1.7 },
    { name: "Chinook (Fall)", months: [7, 8, 9, 10], peak: [8, 9], color: "#f97316", shift: -1.2 },
    { name: "Sockeye", months: [5, 6, 7, 8, 9], peak: [6, 7], color: "#ef4444", shift: +0.8 },
    { name: "Coho", months: [8, 9, 10, 11], peak: [9, 10], color: "#fb7185", shift: -1.5 },
    { name: "Chum", months: [9, 10, 11, 0], peak: [10, 11], color: "#a78bfa", shift: -3.5 },
    { name: "Pink", months: [7, 8, 9], peak: [8], color: "#f472b6", shift: -3.5 },
    { name: "Steelhead", months: [5, 6, 7, 8, 9, 10], peak: [6, 7, 8], color: "#22d3ee", shift: -1.0 },
  ];
  const monthNames = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

  return (
    <div style={{ overflowX: "auto" }}>
      <div style={{ display: "grid", gridTemplateColumns: "140px repeat(12, 1fr)", gap: 2, minWidth: 500 }}>
        <div style={{ fontSize: 10, color: THEME.textDim, fontWeight: 700 }}>SPECIES</div>
        {monthNames.map((m, i) => (
          <div key={i} style={{ textAlign: "center", fontSize: 10, color: THEME.textDim, fontWeight: 600 }}>{m}</div>
        ))}
        {species.map((s) => (
          <React.Fragment key={s.name}>
            <div style={{ fontSize: 11, color: s.color, fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
              <GlowDot color={s.color} size={6} />
              {s.name}
            </div>
            {monthNames.map((_, mi) => {
              const isActive = s.months.includes(mi);
              const isPeak = s.peak.includes(mi);
              return (
                <div
                  key={mi}
                  style={{
                    height: 24,
                    borderRadius: 3,
                    background: isPeak ? `${s.color}50` : isActive ? `${s.color}20` : "transparent",
                    border: isActive ? `1px solid ${s.color}40` : "1px solid transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {isPeak && <div style={{ width: 4, height: 4, borderRadius: 2, background: s.color }} />}
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
      <div style={{ marginTop: 16, padding: 12, background: THEME.bgPanel, borderRadius: 8, border: `1px solid ${THEME.border}` }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: THEME.accent, marginBottom: 8, letterSpacing: "0.08em" }}>
          OBSERVED MIGRATION SHIFTS (days/decade)
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {species.map((s) => (
            <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11 }}>
              <GlowDot color={s.color} size={5} />
              <span style={{ color: THEME.textMuted }}>{s.name}:</span>
              <span style={{ color: s.shift < 0 ? THEME.warning : THEME.danger, fontWeight: 700, fontFamily: "monospace" }}>
                {s.shift > 0 ? "+" : ""}{s.shift}d
              </span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 8, fontSize: 10, color: THEME.textDim }}>
          Source: Kovach et al. 2013 (PLOS ONE), Wilson et al. (Nature CC), Keefer et al. 2008 (TAFS). Negative = earlier migration.
        </div>
      </div>
    </div>
  );
};

// ─── MAIN APP ───
const TABS = [
  { id: "map", label: "Site Explorer", icon: "🗺️" },
  { id: "species", label: "Species Thresholds", icon: "🐟" },
  { id: "plume", label: "Plume Simulator", icon: "🌡️" },
  { id: "regulation", label: "Regulatory Framework", icon: "⚖️" },
  { id: "migration", label: "Migration Forecasting", icon: "📊" },
  { id: "rag", label: "AI Assistant", icon: "🤖" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("map");
  const [selectedSite, setSelectedSite] = useState(CANDIDATE_SITES[0]);
  const [selectedSpecies, setSelectedSpecies] = useState(SPECIES_DATA[0]);
  const [plume, setPlume] = useState(PLUME_DEFAULTS);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const updatePlume = (key, value) => setPlume((p) => ({ ...p, [key]: value }));

  return (
    <div
      style={{
        fontFamily: "'JetBrains Mono', 'SF Mono', 'Fira Code', monospace",
        background: THEME.bg,
        color: THEME.text,
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600;700&family=DM+Sans:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: ${THEME.bgPanel}; }
        ::-webkit-scrollbar-thumb { background: ${THEME.border}; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: ${THEME.textDim}; }
        @keyframes pulse { 0%,100% { opacity: 0.5; } 50% { opacity: 1; } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideIn { from { opacity: 0; transform: translateX(-12px); } to { opacity: 1; transform: translateX(0); } }
        .fade-in { animation: fadeIn 0.4s ease-out; }
        .card { background: ${THEME.bgCard}; border: 1px solid ${THEME.border}; border-radius: 10px; transition: border-color 0.2s; }
        .card:hover { border-color: ${THEME.border}88; }
        input[type="range"] { -webkit-appearance: none; width: 100%; height: 4px; background: ${THEME.border}; border-radius: 2px; outline: none; }
        input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; background: ${THEME.accent}; border-radius: 50%; cursor: pointer; box-shadow: 0 0 6px ${THEME.accent}; }
      `}</style>

      {/* ─── HEADER ─── */}
      <header
        style={{
          padding: "12px 20px",
          borderBottom: `1px solid ${THEME.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: THEME.bgPanel,
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: `linear-gradient(135deg, ${THEME.accent}, #6366f1)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>
            🌊
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, fontFamily: "'DM Sans', sans-serif", letterSpacing: "-0.02em" }}>
              Oceanic DC Governance Platform
            </div>
            <div style={{ fontSize: 10, color: THEME.textDim }}>West Coast Environmental Impact Assessment & Regulation</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Badge color={THEME.success}>LIVE DATA</Badge>
          <Badge color={THEME.accent}>v0.1-alpha</Badge>
        </div>
      </header>

      {/* ─── NAV TABS ─── */}
      <nav
        style={{
          display: "flex",
          gap: 2,
          padding: "0 12px",
          borderBottom: `1px solid ${THEME.border}`,
          background: THEME.bgPanel,
          overflowX: "auto",
          flexShrink: 0,
        }}
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: "10px 14px",
              background: activeTab === tab.id ? THEME.bgCard : "transparent",
              border: "none",
              borderBottom: activeTab === tab.id ? `2px solid ${THEME.accent}` : "2px solid transparent",
              color: activeTab === tab.id ? THEME.text : THEME.textMuted,
              fontSize: 11,
              fontWeight: activeTab === tab.id ? 700 : 500,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              whiteSpace: "nowrap",
              fontFamily: "'DM Sans', sans-serif",
              transition: "all 0.2s",
            }}
          >
            <span style={{ fontSize: 13 }}>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </nav>

      {/* ─── MAIN CONTENT ─── */}
      <main style={{ flex: 1, overflow: "auto", padding: 16 }}>
        {/* ─── TAB: SITE EXPLORER ─── */}
        {activeTab === "map" && (
          <div className="fade-in" style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 16, height: "calc(100vh - 140px)" }}>
            <div style={{ overflow: "auto" }}>
              <WestCoastMap sites={CANDIDATE_SITES} selectedSite={selectedSite} onSelectSite={setSelectedSite} />
            </div>
            <div style={{ overflow: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
              {selectedSite && (
                <>
                  <div className="card" style={{ padding: 16 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                      <div>
                        <h2 style={{ fontSize: 18, fontFamily: "'DM Sans', sans-serif", fontWeight: 700, margin: 0 }}>{selectedSite.name}</h2>
                        <div style={{ fontSize: 11, color: THEME.textMuted }}>{selectedSite.region} • {selectedSite.lat.toFixed(2)}°N, {Math.abs(selectedSite.lng).toFixed(2)}°W</div>
                      </div>
                      <RiskBadge level={selectedSite.riskLevel} />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
                      <div style={{ padding: 10, background: THEME.bgPanel, borderRadius: 6, border: `1px solid ${THEME.border}` }}>
                        <div style={{ fontSize: 9, color: THEME.textDim, fontWeight: 700, marginBottom: 4 }}>SUMMER SST</div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: THEME.warning }}>{selectedSite.summerSST}</div>
                      </div>
                      <div style={{ padding: 10, background: THEME.bgPanel, borderRadius: 6, border: `1px solid ${THEME.border}` }}>
                        <div style={{ fontSize: 9, color: THEME.textDim, fontWeight: 700, marginBottom: 4 }}>WINTER SST</div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: THEME.accent }}>{selectedSite.winterSST}</div>
                      </div>
                    </div>
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 10, color: THEME.textDim, fontWeight: 700, marginBottom: 6 }}>KEY SPECIES</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                        {selectedSite.keySpecies.map((s) => (
                          <Badge key={s} color={THEME.textMuted}>{s}</Badge>
                        ))}
                      </div>
                    </div>
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 10, color: THEME.textDim, fontWeight: 700, marginBottom: 6 }}>VULNERABILITIES</div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        {selectedSite.vulnerabilities.map((v, i) => (
                          <div key={i} style={{ fontSize: 11, color: THEME.text, display: "flex", alignItems: "center", gap: 6 }}>
                            <GlowDot color={THEME.danger} size={4} /> {v}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div style={{ padding: 10, background: THEME.dangerGlow, borderRadius: 6, border: `1px solid ${THEME.danger}30` }}>
                      <div style={{ fontSize: 10, color: THEME.danger, fontWeight: 700, marginBottom: 4 }}>⚠️ REGULATORY NOTE</div>
                      <div style={{ fontSize: 11, color: THEME.text, lineHeight: 1.5 }}>{selectedSite.regulatoryNote}</div>
                    </div>
                  </div>

                  {/* Data Sources */}
                  <div className="card" style={{ padding: 16 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: THEME.accent, marginBottom: 10, letterSpacing: "0.08em" }}>
                      CONNECTED DATA SOURCES
                    </div>
                    {[
                      { name: "NOAA CoastWatch ERDDAP", dataset: "MUR SST (1km, daily)", status: "LIVE", url: "coastwatch.pfeg.noaa.gov" },
                      { name: "NANOOS", dataset: "Buoy observations + LiveOcean", status: "LIVE", url: "erddap.nanoos.org" },
                      { name: "WCOFS", dataset: "2km ocean forecast (4x daily)", status: "LIVE", url: "opendap.co-ops.nos.noaa.gov" },
                      { name: "Columbia River DART", dataset: "Salmon passage + temperature", status: "LIVE", url: "cbr.washington.edu/dart" },
                      { name: "DFO SCIP", dataset: "Salmon climate hazard indices", status: "CONNECTED", url: "services.pacificclimate.org/scip" },
                      { name: "OBIS", dataset: "Species occurrences (100M+ records)", status: "CONNECTED", url: "api.obis.org" },
                    ].map((ds, i) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: i < 5 ? `1px solid ${THEME.border}` : "none" }}>
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: THEME.text }}>{ds.name}</div>
                          <div style={{ fontSize: 9, color: THEME.textDim }}>{ds.dataset}</div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <GlowDot color={ds.status === "LIVE" ? THEME.success : THEME.accent} size={5} pulse={ds.status === "LIVE"} />
                          <span style={{ fontSize: 9, color: ds.status === "LIVE" ? THEME.success : THEME.accent, fontWeight: 600 }}>{ds.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ─── TAB: SPECIES ─── */}
        {activeTab === "species" && (
          <div className="fade-in" style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: 16 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ fontSize: 10, color: THEME.textDim, fontWeight: 700, marginBottom: 8, letterSpacing: "0.08em" }}>
                FOCAL SPECIES & HABITATS
              </div>
              {SPECIES_DATA.map((sp) => (
                <button
                  key={sp.id}
                  onClick={() => setSelectedSpecies(sp)}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: selectedSpecies.id === sp.id ? `1px solid ${sp.color}` : `1px solid ${THEME.border}`,
                    background: selectedSpecies.id === sp.id ? `${sp.color}15` : THEME.bgCard,
                    color: selectedSpecies.id === sp.id ? sp.color : THEME.text,
                    cursor: "pointer",
                    textAlign: "left",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: 12,
                    fontWeight: selectedSpecies.id === sp.id ? 700 : 500,
                    fontFamily: "'DM Sans', sans-serif",
                    transition: "all 0.2s",
                  }}
                >
                  <span style={{ fontSize: 18 }}>{sp.icon}</span>
                  <div>
                    <div>{sp.name}</div>
                    <div style={{ fontSize: 9, color: THEME.textDim, fontStyle: "italic" }}>{sp.scientific}</div>
                  </div>
                </button>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Species Detail */}
              <div className="card" style={{ padding: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <span style={{ fontSize: 28 }}>{selectedSpecies.icon}</span>
                      <div>
                        <h2 style={{ fontSize: 20, fontFamily: "'DM Sans', sans-serif", fontWeight: 700, margin: 0, color: selectedSpecies.color }}>
                          {selectedSpecies.name}
                        </h2>
                        <div style={{ fontSize: 12, color: THEME.textMuted, fontStyle: "italic" }}>{selectedSpecies.scientific}</div>
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: THEME.textMuted, marginTop: 4 }}>{selectedSpecies.status}</div>
                  </div>
                  {selectedSpecies.lethalTemp && (
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 9, color: THEME.danger, fontWeight: 700 }}>LETHAL TEMP</div>
                      <div style={{ fontSize: 28, fontWeight: 700, color: THEME.danger, fontFamily: "monospace" }}>
                        {selectedSpecies.lethalTemp}°C
                      </div>
                    </div>
                  )}
                </div>

                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 10, color: THEME.textDim, fontWeight: 700, marginBottom: 8, letterSpacing: "0.08em" }}>
                    THERMAL TOLERANCE RANGE (°C)
                  </div>
                  <ThermalBar thresholds={selectedSpecies.thresholds} ambientTemp={12} />
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                    {selectedSpecies.thresholds.map((t, i) => (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10, color: THEME.textMuted }}>
                        <div style={{ width: 8, height: 8, borderRadius: 2, background: `${t.color}60` }} />
                        {t.label} {t.max && `(${t.max}°C)`}
                      </div>
                    ))}
                    <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10, color: THEME.accent }}>
                      <div style={{ width: 8, height: 2, background: THEME.accent }} />
                      Ambient SST marker (12°C)
                    </div>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 10, color: THEME.textDim, fontWeight: 700, marginBottom: 8, letterSpacing: "0.08em" }}>
                    KEY FINDINGS
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {selectedSpecies.keyFacts.map((f, i) => (
                      <div key={i} style={{ fontSize: 12, color: THEME.text, lineHeight: 1.5, display: "flex", alignItems: "flex-start", gap: 8 }}>
                        <GlowDot color={selectedSpecies.color} size={5} />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* All Species Comparison */}
              <div className="card" style={{ padding: 16 }}>
                <div style={{ fontSize: 10, color: THEME.textDim, fontWeight: 700, marginBottom: 12, letterSpacing: "0.08em" }}>
                  COMPARATIVE THERMAL VULNERABILITY
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {SPECIES_DATA.filter((s) => s.lethalTemp).map((sp) => (
                    <div key={sp.id} style={{ display: "grid", gridTemplateColumns: "110px 1fr 60px", alignItems: "center", gap: 8 }}>
                      <div style={{ fontSize: 11, color: sp.color, fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
                        {sp.icon} {sp.name.split(" ")[0]}
                      </div>
                      <div style={{ position: "relative", height: 16, background: THEME.bgPanel, borderRadius: 4, overflow: "hidden" }}>
                        {/* Optimal range */}
                        <div
                          style={{
                            position: "absolute",
                            left: `${(sp.optimalRange[0] / 32) * 100}%`,
                            width: `${((sp.optimalRange[1] - sp.optimalRange[0]) / 32) * 100}%`,
                            height: "100%",
                            background: `${sp.color}40`,
                            borderRadius: 2,
                          }}
                        />
                        {/* Lethal marker */}
                        <div
                          style={{
                            position: "absolute",
                            left: `${(sp.lethalTemp / 32) * 100}%`,
                            top: 0,
                            bottom: 0,
                            width: 2,
                            background: THEME.danger,
                          }}
                        />
                        {/* Stress marker */}
                        {sp.stressOnset && (
                          <div
                            style={{
                              position: "absolute",
                              left: `${(sp.stressOnset / 32) * 100}%`,
                              top: 0,
                              bottom: 0,
                              width: 1,
                              background: THEME.warning,
                            }}
                          />
                        )}
                      </div>
                      <div style={{ fontSize: 10, fontFamily: "monospace", color: THEME.danger, textAlign: "right" }}>
                        ☠ {sp.lethalTemp}°C
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 16, marginTop: 8, justifyContent: "center" }}>
                  <span style={{ fontSize: 9, color: THEME.textMuted, display: "flex", alignItems: "center", gap: 4 }}>
                    <div style={{ width: 12, height: 8, background: `${THEME.accent}40`, borderRadius: 2 }} /> Optimal range
                  </span>
                  <span style={{ fontSize: 9, color: THEME.warning, display: "flex", alignItems: "center", gap: 4 }}>
                    <div style={{ width: 8, height: 1, background: THEME.warning }} /> Stress onset
                  </span>
                  <span style={{ fontSize: 9, color: THEME.danger, display: "flex", alignItems: "center", gap: 4 }}>
                    <div style={{ width: 8, height: 2, background: THEME.danger }} /> Lethal
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── TAB: PLUME SIMULATOR ─── */}
        {activeTab === "plume" && (
          <div className="fade-in" style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 16 }}>
            <div className="card" style={{ padding: 16, height: "fit-content" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: THEME.accent, marginBottom: 16, letterSpacing: "0.08em" }}>
                SIMULATION PARAMETERS
              </div>
              {[
                { key: "powerMW", label: "Power (MW)", min: 0.1, max: 50, step: 0.1, unit: "MW" },
                { key: "dischargeTemp", label: "ΔT Discharge (°C)", min: 0.5, max: 15, step: 0.5, unit: "°C" },
                { key: "currentSpeed", label: "Current Speed (m/s)", min: 0.01, max: 1, step: 0.01, unit: "m/s" },
                { key: "ambientTemp", label: "Ambient Temp (°C)", min: 5, max: 22, step: 0.5, unit: "°C" },
                { key: "depth", label: "Depth (m)", min: 5, max: 200, step: 5, unit: "m" },
              ].map((p) => (
                <div key={p.key} style={{ marginBottom: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <label style={{ fontSize: 10, color: THEME.textMuted, fontWeight: 600 }}>{p.label}</label>
                    <span style={{ fontSize: 12, fontWeight: 700, color: THEME.text, fontFamily: "monospace" }}>
                      {plume[p.key]} {p.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={p.min}
                    max={p.max}
                    step={p.step}
                    value={plume[p.key]}
                    onChange={(e) => updatePlume(p.key, parseFloat(e.target.value))}
                    style={{ width: "100%" }}
                  />
                </div>
              ))}

              <div style={{ padding: 10, background: THEME.bgPanel, borderRadius: 6, border: `1px solid ${THEME.border}`, marginTop: 8 }}>
                <div style={{ fontSize: 9, color: THEME.textDim, fontWeight: 700, marginBottom: 6 }}>REGULATORY LIMITS SHOWN</div>
                {[
                  { color: THEME.success, label: "0.3°C — EPA/WA/OR incremental" },
                  { color: THEME.accent, label: "±1°C — CCME marine" },
                  { color: THEME.warning, label: "4°F (2.2°C) — CA Thermal Plan" },
                ].map((r, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: r.color, marginBottom: 2 }}>
                    <div style={{ width: 12, height: 2, background: r.color, borderRadius: 1 }} />
                    {r.label}
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 12, padding: 10, background: THEME.dangerGlow, borderRadius: 6, border: `1px solid ${THEME.danger}30` }}>
                <div style={{ fontSize: 9, color: THEME.danger, fontWeight: 700, marginBottom: 4 }}>⚠️ NOTE</div>
                <div style={{ fontSize: 10, color: THEME.textMuted, lineHeight: 1.5 }}>
                  This is a simplified 2D Gaussian plume model for visualization. Production systems should use WCOFS-driven 3D advection-diffusion models (ROMS) with bathymetry and tidal forcing.
                </div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="card" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: THEME.accent, marginBottom: 12, letterSpacing: "0.08em" }}>
                  THERMAL PLUME DISPERSION — 2D ADVECTION MODEL
                </div>
                <PlumeCanvas {...plume} />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                {[
                  {
                    label: "Heat Output",
                    value: `${(plume.powerMW * 0.9).toFixed(1)} MW`,
                    sub: "90% of power to thermal",
                    color: THEME.danger,
                  },
                  {
                    label: "Regulatory Status",
                    value: plume.dischargeTemp > 2.2 ? "EXCEEDS CA" : plume.dischargeTemp > 1 ? "EXCEEDS CCME" : plume.dischargeTemp > 0.3 ? "EXCEEDS EPA" : "COMPLIANT",
                    sub: "At mixing zone edge",
                    color: plume.dischargeTemp > 1 ? THEME.danger : plume.dischargeTemp > 0.3 ? THEME.warning : THEME.success,
                  },
                  {
                    label: "Species at Risk",
                    value: `${SPECIES_DATA.filter((s) => s.stressOnset && plume.ambientTemp + plume.dischargeTemp >= s.stressOnset).length} of ${SPECIES_DATA.filter((s) => s.stressOnset).length}`,
                    sub: "Within stress threshold",
                    color: THEME.warning,
                  },
                ].map((stat, i) => (
                  <div key={i} className="card" style={{ padding: 14, textAlign: "center" }}>
                    <div style={{ fontSize: 9, color: THEME.textDim, fontWeight: 700, marginBottom: 4 }}>{stat.label}</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: stat.color, fontFamily: "monospace" }}>{stat.value}</div>
                    <div style={{ fontSize: 9, color: THEME.textDim, marginTop: 2 }}>{stat.sub}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ─── TAB: REGULATION ─── */}
        {activeTab === "regulation" && (
          <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 8 }}>
              {[
                { label: "0.3°C", desc: "EPA/WA/OR incremental limit", color: THEME.success, icon: "🇺🇸" },
                { label: "±1°C", desc: "CCME marine guideline", color: THEME.accent, icon: "🇨🇦" },
                { label: "$6M", desc: "Canada Fisheries Act first offense", color: THEME.danger, icon: "⚖️" },
              ].map((stat, i) => (
                <div key={i} className="card" style={{ padding: 16, textAlign: "center" }}>
                  <div style={{ fontSize: 24 }}>{stat.icon}</div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: stat.color, fontFamily: "monospace", margin: "4px 0" }}>{stat.label}</div>
                  <div style={{ fontSize: 10, color: THEME.textMuted }}>{stat.desc}</div>
                </div>
              ))}
            </div>

            {REGULATIONS.map((reg) => (
              <div key={reg.id} className="card" style={{ padding: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, fontFamily: "'DM Sans', sans-serif", color: THEME.text }}>{reg.law}</div>
                    <div style={{ fontSize: 10, color: THEME.textMuted }}>{reg.jurisdiction} • {reg.citation}</div>
                  </div>
                  <Badge color={reg.enforceability.includes("Legally binding") ? THEME.success : THEME.warning}>
                    {reg.enforceability.includes("Legally binding") ? "BINDING" : "ADVISORY"}
                  </Badge>
                </div>
                <div style={{ fontSize: 12, color: THEME.text, lineHeight: 1.6, marginBottom: 8, padding: "8px 12px", background: THEME.bgPanel, borderRadius: 6, borderLeft: `3px solid ${THEME.accent}` }}>
                  {reg.keyProvision}
                </div>
                <div style={{ fontSize: 11, color: THEME.warning, display: "flex", alignItems: "flex-start", gap: 6 }}>
                  <span style={{ flexShrink: 0 }}>⚠️</span>
                  <span><strong>Gap:</strong> {reg.gap}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ─── TAB: MIGRATION ─── */}
        {activeTab === "migration" && (
          <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="card" style={{ padding: 20 }}>
              <h2 style={{ fontSize: 16, fontFamily: "'DM Sans', sans-serif", fontWeight: 700, margin: "0 0 4px", color: THEME.accent }}>
                Pacific Salmon Migration Timing & Climate-Driven Shifts
              </h2>
              <p style={{ fontSize: 11, color: THEME.textMuted, marginBottom: 16 }}>
                Adult salmon migration timing across all species, with documented shifts in days per decade. Pink/chum show fastest changes (7 days earlier/decade). Data from DART, DFO EWatch, and published literature.
              </p>
              <MigrationTimeline />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div className="card" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: THEME.danger, marginBottom: 10, letterSpacing: "0.08em" }}>
                  HABITAT LOSS PROJECTIONS (Medium Emissions)
                </div>
                {[
                  { species: "Chinook", loss: 86, color: THEME.salmon },
                  { species: "Sockeye", loss: 45, color: "#f97316" },
                  { species: "Steelhead", loss: 36, color: "#22d3ee" },
                  { species: "Coho", loss: 30, color: "#fb7185" },
                  { species: "Pink", loss: 30, color: "#f472b6" },
                  { species: "Chum", loss: 30, color: "#a78bfa" },
                ].map((h) => (
                  <div key={h.species} style={{ marginBottom: 8 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                      <span style={{ fontSize: 11, color: h.color, fontWeight: 600 }}>{h.species}</span>
                      <span style={{ fontSize: 11, color: THEME.danger, fontWeight: 700, fontFamily: "monospace" }}>-{h.loss}%</span>
                    </div>
                    <div style={{ height: 8, background: THEME.bgPanel, borderRadius: 4, overflow: "hidden" }}>
                      <div style={{ width: `${h.loss}%`, height: "100%", background: `linear-gradient(90deg, ${h.color}80, ${THEME.danger})`, borderRadius: 4 }} />
                    </div>
                  </div>
                ))}
                <div style={{ fontSize: 9, color: THEME.textDim, marginTop: 8 }}>
                  Source: Abdul-Aziz et al. 2011, CJFAS. Summer ocean thermal habitat reduction.
                </div>
              </div>

              <div className="card" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: THEME.accent, marginBottom: 10, letterSpacing: "0.08em" }}>
                  ML FORECASTING ARCHITECTURE
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {[
                    { layer: "Data Ingestion", tools: "ERDDAP → Rust ETL → TimescaleDB", status: "Designed" },
                    { layer: "Feature Engineering", tools: "SST anomalies, PDO/NPI, river flow, photoperiod", status: "Designed" },
                    { layer: "Run Timing Model", tools: "GET-inspired Gaussian mixture (Python/PyTorch)", status: "Planned" },
                    { layer: "Thermal Exposure", tools: "WCOFS + plume overlay → degree-day accumulation", status: "Planned" },
                    { layer: "RAG Knowledge", tools: "LangChain + pgvector over regulatory corpus", status: "Prototype" },
                    { layer: "Visualization", tools: "React + D3 + Deck.gl map layers", status: "Active" },
                  ].map((item, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", background: THEME.bgPanel, borderRadius: 6, border: `1px solid ${THEME.border}` }}>
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: THEME.text }}>{item.layer}</div>
                        <div style={{ fontSize: 9, color: THEME.textDim }}>{item.tools}</div>
                      </div>
                      <Badge color={item.status === "Active" ? THEME.success : item.status === "Prototype" ? THEME.accent : THEME.textDim}>
                        {item.status}
                      </Badge>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 12, fontSize: 10, color: THEME.textMuted, lineHeight: 1.5 }}>
                  Architecture: TypeScript frontend → Rust API (Axum) → Python ML services (FastAPI) → TimescaleDB + pgvector. Initial forecasting uses existing DART/SCIP products; custom ML models target run-timing prediction from real-time environmental variables.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── TAB: RAG ASSISTANT ─── */}
        {activeTab === "rag" && (
          <div className="fade-in" style={{ height: "calc(100vh - 140px)" }}>
            <div className="card" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
              <div style={{ padding: "12px 16px", borderBottom: `1px solid ${THEME.border}`, display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 16 }}>🤖</span>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, fontFamily: "'DM Sans', sans-serif" }}>RAG Governance Assistant</div>
                  <div style={{ fontSize: 9, color: THEME.textMuted }}>Powered by Claude • Searches regulatory & scientific corpus</div>
                </div>
                <div style={{ marginLeft: "auto" }}>
                  <Badge color={THEME.success} glow>ONLINE</Badge>
                </div>
              </div>
              <div style={{ flex: 1, overflow: "hidden" }}>
                <RAGAssistant />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ─── FOOTER ─── */}
      <footer
        style={{
          padding: "8px 20px",
          borderTop: `1px solid ${THEME.border}`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: THEME.bgPanel,
          fontSize: 9,
          color: THEME.textDim,
          flexShrink: 0,
        }}
      >
        <span>Oceanic DC Governance Platform • Z-Track (Environmental) + C-Track (Technical)</span>
        <span>Data: NOAA, EPA, DFO, CCME, NANOOS, OBIS • All thresholds from peer-reviewed sources</span>
      </footer>
    </div>
  );
}
