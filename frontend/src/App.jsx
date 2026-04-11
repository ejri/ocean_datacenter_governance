import { useState } from "react";
import THEME from "./theme";
import SPECIES_DATA from "./data/species";
import CANDIDATE_SITES, { DATA_SOURCES, PLUME_DEFAULTS } from "./data/sites";
import REGULATIONS from "./data/regulations";
import { HABITAT_LOSS_PROJECTIONS, ML_ARCHITECTURE_LAYERS } from "./data/migration";
import { GlowDot, Badge, RiskBadge, ThermalBar } from "./components/UIComponents";
import WestCoastMap from "./components/WestCoastMap";
import PlumeCanvas from "./components/PlumeCanvas";
import RAGAssistant from "./components/RAGAssistant";
import DocumentManager from "./components/DocumentManager";
import MigrationTimeline from "./components/MigrationTimeline";

// ─── Tab definitions ───
const TABS = [
  { id: "map", label: "Site Explorer", icon: "🗺️" },
  { id: "species", label: "Species Thresholds", icon: "🐟" },
  { id: "plume", label: "Plume Simulator", icon: "🌡️" },
  { id: "regulation", label: "Regulatory Framework", icon: "⚖️" },
  { id: "migration", label: "Migration Forecasting", icon: "📊" },
  { id: "documents", label: "Documents", icon: "📄" },
  { id: "rag", label: "AI Assistant", icon: "🤖" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("map");
  const [selectedSite, setSelectedSite] = useState(CANDIDATE_SITES[0]);
  const [selectedSpecies, setSelectedSpecies] = useState(SPECIES_DATA[0]);
  const [plume, setPlume] = useState(PLUME_DEFAULTS);

  const updatePlume = (key, value) => setPlume((p) => ({ ...p, [key]: value }));

  return (
    <div style={{ fontFamily: "'JetBrains Mono', 'SF Mono', 'Fira Code', monospace", background: THEME.bg, color: THEME.text, minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* ─── HEADER ─── */}
      <header style={{ padding: "12px 20px", borderBottom: `1px solid ${THEME.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: THEME.bgPanel, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: `linear-gradient(135deg, ${THEME.accent}, #6366f1)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>🌊</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, fontFamily: "'DM Sans', sans-serif", letterSpacing: "-0.02em" }}>Oceanic DC Governance Platform</div>
            <div style={{ fontSize: 10, color: THEME.textDim }}>West Coast Environmental Impact Assessment &amp; Regulation</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Badge color={THEME.success}>LIVE DATA</Badge>
          <Badge color={THEME.accent}>v0.1-alpha</Badge>
        </div>
      </header>

      {/* ─── NAV TABS ─── */}
      <nav style={{ display: "flex", gap: 2, padding: "0 12px", borderBottom: `1px solid ${THEME.border}`, background: THEME.bgPanel, overflowX: "auto", flexShrink: 0 }}>
        {TABS.map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{ padding: "10px 14px", background: activeTab === tab.id ? THEME.bgCard : "transparent", border: "none", borderBottom: activeTab === tab.id ? `2px solid ${THEME.accent}` : "2px solid transparent", color: activeTab === tab.id ? THEME.text : THEME.textMuted, fontSize: 11, fontWeight: activeTab === tab.id ? 700 : 500, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap", fontFamily: "'DM Sans', sans-serif", transition: "all 0.2s" }}>
            <span style={{ fontSize: 13 }}>{tab.icon}</span>{tab.label}
          </button>
        ))}
      </nav>

      {/* ─── MAIN CONTENT ─── */}
      <main style={{ flex: 1, overflow: "auto", padding: 16 }}>

        {/* ── TAB: SITE EXPLORER ── */}
        {activeTab === "map" && (
          <div className="fade-in" style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 16, height: "calc(100vh - 140px)" }}>
            <div style={{ overflow: "auto" }}>
              <WestCoastMap sites={CANDIDATE_SITES} selectedSite={selectedSite} onSelectSite={setSelectedSite} />
            </div>
            <div style={{ overflow: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
              {selectedSite && (<>
                <div className="card" style={{ padding: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <div>
                      <h2 style={{ fontSize: 18, fontFamily: "'DM Sans', sans-serif", fontWeight: 700, margin: 0 }}>{selectedSite.name}</h2>
                      <div style={{ fontSize: 11, color: THEME.textMuted }}>{selectedSite.region} &bull; {selectedSite.lat.toFixed(2)}&deg;N, {Math.abs(selectedSite.lng).toFixed(2)}&deg;W</div>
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
                      {selectedSite.keySpecies.map((s) => <Badge key={s} color={THEME.textMuted}>{s}</Badge>)}
                    </div>
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 10, color: THEME.textDim, fontWeight: 700, marginBottom: 6 }}>VULNERABILITIES</div>
                    {selectedSite.vulnerabilities.map((v, i) => (
                      <div key={i} style={{ fontSize: 11, color: THEME.text, display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}><GlowDot color={THEME.danger} size={4} /> {v}</div>
                    ))}
                  </div>
                  <div style={{ padding: 10, background: THEME.dangerGlow, borderRadius: 6, border: `1px solid ${THEME.danger}30` }}>
                    <div style={{ fontSize: 10, color: THEME.danger, fontWeight: 700, marginBottom: 4 }}>⚠️ REGULATORY NOTE</div>
                    <div style={{ fontSize: 11, color: THEME.text, lineHeight: 1.5 }}>{selectedSite.regulatoryNote}</div>
                  </div>
                </div>
                <div className="card" style={{ padding: 16 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: THEME.accent, marginBottom: 10, letterSpacing: "0.08em" }}>CONNECTED DATA SOURCES</div>
                  {DATA_SOURCES.map((ds, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: i < DATA_SOURCES.length - 1 ? `1px solid ${THEME.border}` : "none" }}>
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
              </>)}
            </div>
          </div>
        )}

        {/* ── TAB: SPECIES THRESHOLDS ── */}
        {activeTab === "species" && (
          <div className="fade-in" style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: 16 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ fontSize: 10, color: THEME.textDim, fontWeight: 700, marginBottom: 8, letterSpacing: "0.08em" }}>FOCAL SPECIES &amp; HABITATS</div>
              {SPECIES_DATA.map((sp) => (
                <button key={sp.id} onClick={() => setSelectedSpecies(sp)} style={{ padding: "10px 12px", borderRadius: 8, border: selectedSpecies.id === sp.id ? `1px solid ${sp.color}` : `1px solid ${THEME.border}`, background: selectedSpecies.id === sp.id ? `${sp.color}15` : THEME.bgCard, color: selectedSpecies.id === sp.id ? sp.color : THEME.text, cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: selectedSpecies.id === sp.id ? 700 : 500, fontFamily: "'DM Sans', sans-serif", transition: "all 0.2s" }}>
                  <span style={{ fontSize: 18 }}>{sp.icon}</span>
                  <div><div>{sp.name}</div><div style={{ fontSize: 9, color: THEME.textDim, fontStyle: "italic" }}>{sp.scientific}</div></div>
                </button>
              ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="card" style={{ padding: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <span style={{ fontSize: 28 }}>{selectedSpecies.icon}</span>
                      <div>
                        <h2 style={{ fontSize: 20, fontFamily: "'DM Sans', sans-serif", fontWeight: 700, margin: 0, color: selectedSpecies.color }}>{selectedSpecies.name}</h2>
                        <div style={{ fontSize: 12, color: THEME.textMuted, fontStyle: "italic" }}>{selectedSpecies.scientific}</div>
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: THEME.textMuted, marginTop: 4 }}>{selectedSpecies.status}</div>
                  </div>
                  {selectedSpecies.lethalTemp && (
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 9, color: THEME.danger, fontWeight: 700 }}>LETHAL TEMP</div>
                      <div style={{ fontSize: 28, fontWeight: 700, color: THEME.danger, fontFamily: "monospace" }}>{selectedSpecies.lethalTemp}&deg;C</div>
                    </div>
                  )}
                </div>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 10, color: THEME.textDim, fontWeight: 700, marginBottom: 8, letterSpacing: "0.08em" }}>THERMAL TOLERANCE RANGE (&deg;C)</div>
                  <ThermalBar thresholds={selectedSpecies.thresholds} ambientTemp={12} />
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                    {selectedSpecies.thresholds.map((t, i) => (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10, color: THEME.textMuted }}>
                        <div style={{ width: 8, height: 8, borderRadius: 2, background: `${t.color}60` }} />{t.label} {t.max && `(${t.max}°C)`}
                      </div>
                    ))}
                    <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10, color: THEME.accent }}>
                      <div style={{ width: 8, height: 2, background: THEME.accent }} />Ambient SST marker (12&deg;C)
                    </div>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 10, color: THEME.textDim, fontWeight: 700, marginBottom: 8, letterSpacing: "0.08em" }}>KEY FINDINGS</div>
                  {selectedSpecies.keyFacts.map((f, i) => (
                    <div key={i} style={{ fontSize: 12, color: THEME.text, lineHeight: 1.5, display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 4 }}>
                      <GlowDot color={selectedSpecies.color} size={5} /><span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card" style={{ padding: 16 }}>
                <div style={{ fontSize: 10, color: THEME.textDim, fontWeight: 700, marginBottom: 12, letterSpacing: "0.08em" }}>COMPARATIVE THERMAL VULNERABILITY</div>
                {SPECIES_DATA.filter((s) => s.lethalTemp).map((sp) => (
                  <div key={sp.id} style={{ display: "grid", gridTemplateColumns: "110px 1fr 60px", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <div style={{ fontSize: 11, color: sp.color, fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>{sp.icon} {sp.name.split(" ")[0]}</div>
                    <div style={{ position: "relative", height: 16, background: THEME.bgPanel, borderRadius: 4, overflow: "hidden" }}>
                      <div style={{ position: "absolute", left: `${(sp.optimalRange[0] / 32) * 100}%`, width: `${((sp.optimalRange[1] - sp.optimalRange[0]) / 32) * 100}%`, height: "100%", background: `${sp.color}40`, borderRadius: 2 }} />
                      <div style={{ position: "absolute", left: `${(sp.lethalTemp / 32) * 100}%`, top: 0, bottom: 0, width: 2, background: THEME.danger }} />
                      {sp.stressOnset && <div style={{ position: "absolute", left: `${(sp.stressOnset / 32) * 100}%`, top: 0, bottom: 0, width: 1, background: THEME.warning }} />}
                    </div>
                    <div style={{ fontSize: 10, fontFamily: "monospace", color: THEME.danger, textAlign: "right" }}>☠ {sp.lethalTemp}&deg;C</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB: PLUME SIMULATOR ── */}
        {activeTab === "plume" && (
          <div className="fade-in" style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 16 }}>
            <div className="card" style={{ padding: 16, height: "fit-content" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: THEME.accent, marginBottom: 16, letterSpacing: "0.08em" }}>SIMULATION PARAMETERS</div>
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
                    <span style={{ fontSize: 12, fontWeight: 700, color: THEME.text, fontFamily: "monospace" }}>{plume[p.key]} {p.unit}</span>
                  </div>
                  <input type="range" min={p.min} max={p.max} step={p.step} value={plume[p.key]} onChange={(e) => updatePlume(p.key, parseFloat(e.target.value))} style={{ width: "100%" }} />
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
                    <div style={{ width: 12, height: 2, background: r.color, borderRadius: 1 }} />{r.label}
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 12, padding: 10, background: THEME.dangerGlow, borderRadius: 6, border: `1px solid ${THEME.danger}30` }}>
                <div style={{ fontSize: 9, color: THEME.danger, fontWeight: 700, marginBottom: 4 }}>⚠️ NOTE</div>
                <div style={{ fontSize: 10, color: THEME.textMuted, lineHeight: 1.5 }}>This simulator uses a 2D advection-diffusion temperature field with mixing and buoyant rise terms. It is suitable for screening, not permit-grade hydrodynamic certification.</div>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="card" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: THEME.accent, marginBottom: 12, letterSpacing: "0.08em" }}>THERMAL PLUME DISPERSION — 2D ADVECTION MODEL</div>
                <PlumeCanvas {...plume} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                {[
                  { label: "Heat Output", value: `${(plume.powerMW * 0.9).toFixed(1)} MW`, sub: "90% of power to thermal", color: THEME.danger },
                  { label: "Regulatory Status", value: plume.dischargeTemp > 2.2 ? "EXCEEDS CA" : plume.dischargeTemp > 1 ? "EXCEEDS CCME" : plume.dischargeTemp > 0.3 ? "EXCEEDS EPA" : "COMPLIANT", sub: "At mixing zone edge", color: plume.dischargeTemp > 1 ? THEME.danger : plume.dischargeTemp > 0.3 ? THEME.warning : THEME.success },
                  { label: "Species at Risk", value: `${SPECIES_DATA.filter((s) => s.stressOnset && plume.ambientTemp + plume.dischargeTemp >= s.stressOnset).length} of ${SPECIES_DATA.filter((s) => s.stressOnset).length}`, sub: "Within stress threshold", color: THEME.warning },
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

        {/* ── TAB: REGULATORY FRAMEWORK ── */}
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
                    <div style={{ fontSize: 10, color: THEME.textMuted }}>{reg.jurisdiction} &bull; {reg.citation}</div>
                  </div>
                  <Badge color={reg.enforceability.includes("Legally binding") ? THEME.success : THEME.warning}>
                    {reg.enforceability.includes("Legally binding") ? "BINDING" : "ADVISORY"}
                  </Badge>
                </div>
                <div style={{ fontSize: 12, color: THEME.text, lineHeight: 1.6, marginBottom: 8, padding: "8px 12px", background: THEME.bgPanel, borderRadius: 6, borderLeft: `3px solid ${THEME.accent}` }}>{reg.keyProvision}</div>
                <div style={{ fontSize: 11, color: THEME.warning, display: "flex", alignItems: "flex-start", gap: 6 }}>
                  <span style={{ flexShrink: 0 }}>⚠️</span><span><strong>Gap:</strong> {reg.gap}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── TAB: MIGRATION FORECASTING ── */}
        {activeTab === "migration" && (
          <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="card" style={{ padding: 20 }}>
              <h2 style={{ fontSize: 16, fontFamily: "'DM Sans', sans-serif", fontWeight: 700, margin: "0 0 4px", color: THEME.accent }}>Pacific Salmon Migration Timing &amp; Climate-Driven Shifts</h2>
              <p style={{ fontSize: 11, color: THEME.textMuted, marginBottom: 16 }}>Adult salmon migration timing across all species, with documented shifts in days per decade. Pink/chum show fastest changes (7 days earlier/decade).</p>
              <MigrationTimeline />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div className="card" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: THEME.danger, marginBottom: 10, letterSpacing: "0.08em" }}>HABITAT LOSS PROJECTIONS (Medium Emissions)</div>
                {HABITAT_LOSS_PROJECTIONS.map((h) => (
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
                <div style={{ fontSize: 9, color: THEME.textDim, marginTop: 8 }}>Source: Abdul-Aziz et al. 2011, CJFAS.</div>
              </div>
              <div className="card" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: THEME.accent, marginBottom: 10, letterSpacing: "0.08em" }}>ML FORECASTING ARCHITECTURE</div>
                {ML_ARCHITECTURE_LAYERS.map((item, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", background: THEME.bgPanel, borderRadius: 6, border: `1px solid ${THEME.border}`, marginBottom: 6 }}>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: THEME.text }}>{item.layer}</div>
                      <div style={{ fontSize: 9, color: THEME.textDim }}>{item.tools}</div>
                    </div>
                    <Badge color={item.status === "Active" ? THEME.success : item.status === "Prototype" ? THEME.accent : THEME.textDim}>{item.status}</Badge>
                  </div>
                ))}
                <div style={{ marginTop: 12, fontSize: 10, color: THEME.textMuted, lineHeight: 1.5 }}>Architecture: TypeScript frontend → Rust API (Axum) → Python ML services (FastAPI) → TimescaleDB + pgvector.</div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB: DOCUMENTS ── */}
        {activeTab === "documents" && (
          <div className="fade-in">
            <DocumentManager />
          </div>
        )}

        {/* ── TAB: RAG ASSISTANT ── */}
        {activeTab === "rag" && (
          <div className="fade-in" style={{ height: "calc(100vh - 140px)" }}>
            <div className="card" style={{ height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
              <RAGAssistant />
            </div>
          </div>
        )}
      </main>

      {/* ─── FOOTER ─── */}
      <footer style={{ padding: "8px 20px", borderTop: `1px solid ${THEME.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", background: THEME.bgPanel, fontSize: 9, color: THEME.textDim, flexShrink: 0 }}>
        <span>Oceanic DC Governance Platform &bull; Z-Track (Environmental) + C-Track (Technical)</span>
        <span>Data: NOAA, EPA, DFO, CCME, NANOOS, OBIS &bull; All thresholds from peer-reviewed sources</span>
      </footer>
    </div>
  );
}
