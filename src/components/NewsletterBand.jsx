import React from "react";
import { useNewsletter } from "../context/NewsletterContext";

/**
 * Single shared form state (NewsletterProvider) — three non-intrusive placements.
 * Styling aligns with design/design-system.json (cards, borders, accent).
 */
export default function NewsletterBand({ variant = "footer" }) {
  const { email, setEmail, regUpdates, setRegUpdates, busy, submit } = useNewsletter();
  const emailId = `nl-email-${variant}`;
  const chkId = `nl-regs-${variant}`;

  const inner = (
    <form
      onSubmit={submit}
      className={`flex flex-col gap-3 md:flex-row md:items-end md:justify-between ${
        variant === "hero"
          ? "rounded-ds-xl border border-border bg-surface px-3 py-3 shadow-card md:px-4"
          : variant === "mid"
            ? "rounded-ds-xl border border-border bg-canvas-subtle p-4 shadow-card md:p-5"
            : "rounded-ds-xl border border-border bg-canvas-subtle p-4 shadow-card"
      }`}
      aria-label="Newsletter signup"
      data-tour={variant === "footer" ? "footer-newsletter" : undefined}
    >
      <div className="min-w-0 flex-1">
        <label htmlFor={emailId} className="mb-1 block text-xs font-semibold uppercase tracking-wide text-fg-tertiary">
          Email
        </label>
        <input
          id={emailId}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@organization.org"
          autoComplete="email"
          className="w-full rounded-ds border border-border bg-surface px-3 py-2 text-sm text-fg focus:outline-none focus-visible:shadow-focus"
        />
      </div>
      <label htmlFor={chkId} className="flex cursor-pointer items-center gap-2 whitespace-nowrap text-xs text-fg-secondary md:pb-2">
        <input id={chkId} type="checkbox" checked={regUpdates} onChange={(e) => setRegUpdates(e.target.checked)} className="rounded border-border" />
        Regulation updates too?
      </label>
      <button
        type="submit"
        disabled={busy}
        className="shrink-0 rounded-ds bg-accent px-5 py-2 text-sm font-semibold text-white transition-colors duration-fast hover:bg-accent-hover focus:outline-none focus-visible:shadow-focus disabled:opacity-50"
      >
        {busy ? "…" : "Subscribe"}
      </button>
    </form>
  );

  if (variant === "hero") {
    return (
      <div className="border-b border-border bg-canvas-subtle px-4 py-3 md:px-8">
        <div className="mx-auto max-w-content">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-tertiary">Subscribe for updates</p>
          {inner}
        </div>
      </div>
    );
  }

  if (variant === "mid") {
    return (
      <section className="my-6" aria-labelledby="nl-mid-heading">
        <h2 id="nl-mid-heading" className="sr-only">
          Subscribe for updates
        </h2>
        {inner}
      </section>
    );
  }

  return (
    <div id="site-newsletter" className="sticky bottom-0 z-40 scroll-mt-24 border-t border-border bg-surface/95 py-4 backdrop-blur-sm md:py-5">
      <div className="mx-auto max-w-content px-4 md:px-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-tertiary">Subscribe for updates</p>
        {inner}
      </div>
    </div>
  );
}
