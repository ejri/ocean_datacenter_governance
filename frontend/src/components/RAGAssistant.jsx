import React, { useState, useEffect, useRef } from "react";
import { THEME } from "../theme";
import { Badge } from "./UIComponents";

export default function RAGAssistant() {
  const apiBaseUrl = (typeof import.meta !== "undefined" ? import.meta.env?.VITE_API_BASE_URL : "") || "";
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
      const response = await fetch(`${apiBaseUrl}/api/chat/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages.filter((m, i) => m.role !== "assistant" || i > 0).slice(-6), userMsg],
        }),
      });

      if (!response.ok) {
        throw new Error("Backend request failed");
      }

      const data = await response.json();
      const text = data.text || "I couldn't generate a response. Please try again.";
      setMessages((m) => [...m, { role: "assistant", content: text }]);
    } catch (err) {
      setMessages((m) => [...m, {
        role: "assistant",
        content: "Connection error. The backend API may be unavailable.\n\nTry asking about: EPA Region 10 temperature criteria, CCME guidelines, salmon thermal thresholds, or specific site assessments.",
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
