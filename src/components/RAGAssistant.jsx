import React, { useState, useEffect, useRef } from "react";
import { THEME } from "../theme";
import { Badge } from "./UIComponents";

const SYSTEM_PROMPT = `You are the Oceanic Data Center Governance RAG Assistant. You answer questions about environmental regulation of oceanic data centers on North America's West Coast. Your knowledge base includes:

THERMAL THRESHOLDS:
- EPA Region 10: Spawning 13C, Rearing 16C, Migration 18C (7-DADMax). Incremental limit: 0.3C above ambient.
- CCME Marine: plus/minus 1C at any time/location/depth. Max rate: 0.5C/hour.
- California Thermal Plan: >4F (2.2C) above natural PROHIBITED in enclosed bays including SF Bay.
- Washington WAC 173-201A: 0.3C cumulative human warming max.
- BC: plus/minus 1C standard, Fisheries Act section 36(3) absolute prohibition on deleterious substances including heated water.

SPECIES DATA:
- Chinook: lethal at 25.1C, spawning max 13C, migration blocked 21C, disease 100% at >=20.6C
- Coho: growth cessation 20.3C, 37% subpops already stressed
- Sockeye: CTmax 21-25C varies by population (Eliason 2011)
- Eelgrass: die-back >23C, LT50 25.6-27.6C, 17% of CA stock in SF Bay
- SRKW: 73-80 individuals, Chinook prey dependent, noise-sensitive
- Bull kelp: gametophyte lethal 20-22C, 90% loss in 2014-16 heatwave

CASE STUDIES:
- Diablo Canyon: 11C discharge, 9,365 acre/yr impact, $5.9M settlement
- San Onofre: 10.6C above intake, 179 acres kelp destroyed, $153M mitigation
- Project Natick: 240kW, thousandths of a degree impact, discontinued 2024
- NetworkOcean: warned by BCDC/RWQCB in 2024 for SF Bay proposal

Keep answers concise, cite specific regulations and thresholds, and note uncertainties. Format with markdown.`;

export default function RAGAssistant() {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "I'm the Oceanic DC Governance Assistant. I can answer questions about thermal discharge regulations, species thresholds, and environmental impacts. Ask me anything \u2014 e.g., 'What temperature limits apply in Puget Sound?' or 'How does thermal discharge affect Chinook salmon spawning?'",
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
      const apiKey = typeof import.meta !== "undefined" ? (import.meta.env?.VITE_ANTHROPIC_API_KEY || "") : "";
      const headers = { "Content-Type": "application/json" };
      if (apiKey) headers["x-api-key"] = apiKey;

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: [...messages.filter((m, i) => m.role !== "assistant" || i > 0).slice(-6), userMsg],
        }),
      });

      const data = await response.json();
      const text = data.content?.map((c) => c.text || "").join("\n") || "I couldn't generate a response. Please try again.";
      setMessages((m) => [...m, { role: "assistant", content: text }]);
    } catch (err) {
      setMessages((m) => [...m, {
        role: "assistant",
        content: "Connection error. The RAG system requires API connectivity. In production, this queries the vector store over regulatory and scientific documents.\n\nTry asking about: EPA Region 10 temperature criteria, CCME guidelines, salmon thermal thresholds, or specific site assessments.",
      }]);
    }
    setLoading(false);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ padding: "12px 16px", borderBottom: `1px solid ${THEME.border}`, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 16 }}>🤖</span>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, fontFamily: "'DM Sans', sans-serif" }}>RAG Governance Assistant</div>
          <div style={{ fontSize: 9, color: THEME.textMuted }}>Powered by Claude \u2022 Searches regulatory & scientific corpus</div>
        </div>
        <div style={{ marginLeft: "auto" }}><Badge color={THEME.success} glow>ONLINE</Badge></div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
        {messages.map((m, i) => (
          <div key={i} style={{
            alignSelf: m.role === "user" ? "flex-end" : "flex-start",
            maxWidth: "85%", padding: "10px 14px", borderRadius: 12,
            background: m.role === "user" ? THEME.accent + "20" : THEME.bgCard,
            border: `1px solid ${m.role === "user" ? THEME.accent + "40" : THEME.border}`,
            fontSize: 13, lineHeight: 1.6, color: THEME.text, whiteSpace: "pre-wrap",
          }}>
            {m.role === "assistant" && (
              <div style={{ fontSize: 10, color: THEME.accent, fontWeight: 700, marginBottom: 4, letterSpacing: "0.08em" }}>RAG ASSISTANT</div>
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
          value={query} onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          placeholder="Ask about regulations, species, or impacts..."
          style={{
            flex: 1, padding: "10px 14px", borderRadius: 8,
            border: `1px solid ${THEME.border}`, background: THEME.bgPanel,
            color: THEME.text, fontSize: 13, outline: "none", fontFamily: "inherit",
          }}
        />
        <button onClick={handleSubmit} disabled={loading} style={{
          padding: "10px 20px", borderRadius: 8, border: "none",
          background: THEME.accent, color: "#fff", fontSize: 13,
          fontWeight: 600, cursor: loading ? "wait" : "pointer",
          opacity: loading ? 0.5 : 1, fontFamily: "inherit",
        }}>
          Ask
        </button>
      </div>
    </div>
  );
}
