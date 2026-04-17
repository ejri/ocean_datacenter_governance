import React from "react";
import { CHANGELOG } from "../copy/changelog";

export default function WhatsNewModal({ open, onClose }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="wn-title">
      <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close" onClick={onClose} />
      <div className="relative z-[101] max-h-[85vh] w-full max-w-content overflow-y-auto rounded-ds-2xl border border-border bg-surface p-6 shadow-modal">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="wn-title" className="text-xl font-bold text-fg">
            What’s new
          </h2>
          <button type="button" onClick={onClose} className="rounded-ds p-1 text-fg-tertiary hover:bg-canvas-subtle">
            ✕
          </button>
        </div>
        <ul className="space-y-6">
          {CHANGELOG.map((entry) => (
            <li key={entry.version} className="border-b border-border pb-4 last:border-0">
              <div className="mb-2 flex flex-wrap items-baseline gap-2">
                <span className="text-sm font-bold text-accent">{entry.version}</span>
                <span className="text-xs text-fg-tertiary">{entry.date}</span>
              </div>
              <ul className="list-disc space-y-1 pl-5 text-sm text-fg-secondary">
                {entry.items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
