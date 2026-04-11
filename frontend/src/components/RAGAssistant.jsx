import React, { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { THEME } from "../theme";
import { Badge } from "./UIComponents";

function groupDocumentSources(sources) {
  const docSources = sources.filter((s) => s.type === "document");
  const webSources = sources.filter((s) => s.type === "web");

  const grouped = new Map();
  for (const src of docSources) {
    if (!grouped.has(src.document_id)) {
      grouped.set(src.document_id, { filename: src.filename || src.document_id, chunks: [] });
    }
    grouped.get(src.document_id).chunks.push(src);
  }

  // Merge page numbers and headings per document group
  const docGroups = Array.from(grouped.entries()).map(([docId, group]) => {
    const allPages = new Set();
    const allHeadings = new Set();
    for (const chunk of group.chunks) {
      if (chunk.pages) chunk.pages.split(",").map((p) => p.trim()).filter(Boolean).forEach((p) => allPages.add(p));
      if (chunk.headings) allHeadings.add(chunk.headings);
    }
    return {
      document_id: docId,
      filename: group.filename,
      pages: Array.from(allPages).sort((a, b) => Number(a) - Number(b)),
      headings: Array.from(allHeadings),
      chunks: group.chunks,
    };
  });

  return { docGroups, webSources };
}

function SourcesPanel({ sources }) {
  const [expanded, setExpanded] = useState(false);
  const [expandedChunks, setExpandedChunks] = useState(new Set());

  if (!sources || sources.length === 0) return null;

  const { docGroups, webSources } = groupDocumentSources(sources);
  const totalCount = docGroups.length + webSources.length;

  const toggleChunk = (key) => {
    setExpandedChunks((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  return (
    <div style={{ marginTop: 8 }}>
      <button
        onClick={() => setExpanded(!expanded)}
        style={{
          background: "transparent", border: `1px solid ${THEME.border}`, borderRadius: 6,
          padding: "4px 10px", fontSize: 11, color: THEME.textMuted, cursor: "pointer",
          fontFamily: "inherit", display: "flex", alignItems: "center", gap: 4,
        }}
      >
        <span style={{ fontSize: 10, transform: expanded ? "rotate(90deg)" : "rotate(0deg)", transition: "transform 0.15s", display: "inline-block" }}>▶</span>
        Sources ({totalCount})
      </button>

      {expanded && (
        <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 8 }}>
          {/* Document Sources — grouped by document */}
          {docGroups.map((group) => (
            <div key={group.document_id} style={{
              borderLeft: `3px solid ${THEME.accent}`,
              background: THEME.bgPanel,
              borderRadius: "0 8px 8px 0",
              padding: "10px 12px",
              border: `1px solid ${THEME.border}`,
              borderLeftColor: THEME.accent,
              borderLeftWidth: 3,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <span style={{ fontSize: 14 }}>📄</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: THEME.text, fontFamily: "'DM Sans', sans-serif" }}>
                  {group.filename}
                </span>
                {group.chunks.length > 1 && (
                  <Badge color={THEME.accent}>{group.chunks.length} sections</Badge>
                )}
              </div>

              {group.pages.length > 0 && (
                <div style={{ fontSize: 10, color: THEME.textMuted, marginBottom: 4 }}>
                  Pages: {group.pages.join(", ")}
                </div>
              )}

              {group.headings.map((h, i) => (
                <div key={i} style={{ fontSize: 10, color: THEME.textDim, marginBottom: 2 }}>
                  § {h}
                </div>
              ))}

              {/* Expandable chunk previews */}
              {group.chunks.map((chunk, ci) => {
                const chunkKey = `${group.document_id}-${ci}`;
                const isOpen = expandedChunks.has(chunkKey);
                return (
                  <div key={ci} style={{ marginTop: 6 }}>
                    <button
                      onClick={() => toggleChunk(chunkKey)}
                      style={{
                        background: "transparent", border: "none", padding: 0, fontSize: 10,
                        color: THEME.accent, cursor: "pointer", fontFamily: "inherit",
                        display: "flex", alignItems: "center", gap: 3,
                      }}
                    >
                      <span style={{ transform: isOpen ? "rotate(90deg)" : "rotate(0deg)", transition: "transform 0.15s", display: "inline-block" }}>▶</span>
                      Excerpt {ci + 1}
                    </button>
                    {isOpen && chunk.chunk_text && (
                      <div style={{
                        marginTop: 4, padding: "6px 8px", borderRadius: 4,
                        background: THEME.bgCard, fontSize: 11, color: THEME.textMuted,
                        lineHeight: 1.5, whiteSpace: "pre-wrap",
                      }}>
                        {chunk.chunk_text}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}

          {/* Web Sources */}
          {webSources.map((src, i) => (
            <div key={`web-${i}`} style={{
              borderLeft: `3px solid ${THEME.success}`,
              background: THEME.bgPanel,
              borderRadius: "0 8px 8px 0",
              padding: "10px 12px",
              border: `1px solid ${THEME.border}`,
              borderLeftColor: THEME.success,
              borderLeftWidth: 3,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                <span style={{ fontSize: 14 }}>🌐</span>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontSize: 12, fontWeight: 700, color: THEME.accent, textDecoration: "none", fontFamily: "'DM Sans', sans-serif" }}
                >
                  {src.title || src.url}
                </a>
              </div>
              <div style={{ display: "flex", gap: 8, fontSize: 10, color: THEME.textDim, marginBottom: 4 }}>
                {src.source && <span>{src.source}</span>}
                {src.published_at && <span>· {src.published_at}</span>}
              </div>
              {src.snippet && (
                <div style={{ fontSize: 11, color: THEME.textMuted, lineHeight: 1.4 }}>
                  {src.snippet.length > 200 ? src.snippet.slice(0, 200) + "…" : src.snippet}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const markdownComponents = {
  p: ({ children }) => <p style={{ margin: "4px 0" }}>{children}</p>,
  h1: ({ children }) => <h1 style={{ fontSize: 18, fontWeight: 700, margin: "12px 0 4px", fontFamily: "'DM Sans', sans-serif", color: THEME.text }}>{children}</h1>,
  h2: ({ children }) => <h2 style={{ fontSize: 16, fontWeight: 700, margin: "10px 0 4px", fontFamily: "'DM Sans', sans-serif", color: THEME.text }}>{children}</h2>,
  h3: ({ children }) => <h3 style={{ fontSize: 14, fontWeight: 700, margin: "8px 0 4px", fontFamily: "'DM Sans', sans-serif", color: THEME.text }}>{children}</h3>,
  ul: ({ children }) => <ul style={{ margin: "4px 0", paddingLeft: 20 }}>{children}</ul>,
  ol: ({ children }) => <ol style={{ margin: "4px 0", paddingLeft: 20 }}>{children}</ol>,
  li: ({ children }) => <li style={{ margin: "2px 0" }}>{children}</li>,
  a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" style={{ color: THEME.accent, textDecoration: "underline" }}>{children}</a>,
  code: ({ inline, children }) => inline
    ? <code style={{ background: THEME.bgPanel, padding: "1px 4px", borderRadius: 3, fontSize: 12, fontFamily: "'JetBrains Mono', monospace" }}>{children}</code>
    : <pre style={{ background: THEME.bgPanel, padding: 10, borderRadius: 6, overflow: "auto", fontSize: 12, margin: "4px 0", border: `1px solid ${THEME.border}` }}><code>{children}</code></pre>,
  blockquote: ({ children }) => <blockquote style={{ borderLeft: `3px solid ${THEME.accent}`, paddingLeft: 12, margin: "4px 0", color: THEME.textMuted }}>{children}</blockquote>,
  table: ({ children }) => <div style={{ overflow: "auto", margin: "4px 0" }}><table style={{ borderCollapse: "collapse", fontSize: 12, width: "100%" }}>{children}</table></div>,
  th: ({ children }) => <th style={{ borderBottom: `2px solid ${THEME.border}`, padding: "6px 10px", textAlign: "left", fontWeight: 700, color: THEME.text }}>{children}</th>,
  td: ({ children }) => <td style={{ borderBottom: `1px solid ${THEME.border}`, padding: "4px 10px", color: THEME.textMuted }}>{children}</td>,
  strong: ({ children }) => <strong style={{ fontWeight: 700, color: THEME.text }}>{children}</strong>,
};

export default function RAGAssistant() {
  const apiBaseUrl = (typeof import.meta !== "undefined" ? import.meta.env?.VITE_API_BASE_URL : "") || "";
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "I'm the Oceanic DC Governance Assistant. I can answer questions about thermal discharge regulations, species thresholds, and environmental impacts. Ask me anything \u2014 e.g., 'What temperature limits apply in Puget Sound?' or 'How does thermal discharge affect Chinook salmon spawning?'",
      sources: [],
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
      const sources = data.sources || [];
      setMessages((m) => [...m, { role: "assistant", content: text, sources }]);
    } catch (err) {
      setMessages((m) => [...m, {
        role: "assistant",
        content: "Connection error. The backend API may be unavailable.\n\nTry asking about: EPA Region 10 temperature criteria, CCME guidelines, salmon thermal thresholds, or specific site assessments.",
        sources: [],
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
            maxWidth: "85%",
          }}>
            <div style={{
              padding: "10px 14px", borderRadius: 12,
              background: m.role === "user" ? THEME.accent + "20" : THEME.bgCard,
              border: `1px solid ${m.role === "user" ? THEME.accent + "40" : THEME.border}`,
              fontSize: 13, lineHeight: 1.6, color: THEME.text,
            }}>
              {m.role === "assistant" && (
                <div style={{ fontSize: 10, color: THEME.accent, fontWeight: 700, marginBottom: 4, letterSpacing: "0.08em" }}>RAG ASSISTANT</div>
              )}
              {m.role === "assistant" ? (
                <div className="markdown-body">
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                    {m.content}
                  </ReactMarkdown>
                </div>
              ) : (
                <span style={{ whiteSpace: "pre-wrap" }}>{m.content}</span>
              )}
            </div>
            {m.role === "assistant" && m.sources && m.sources.length > 0 && (
              <SourcesPanel sources={m.sources} />
            )}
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
