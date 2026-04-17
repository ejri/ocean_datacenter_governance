import React, { useState } from "react";
import { toast } from "sonner";

/** Mailchimp / generic POST URL (list subscribe endpoint or Formspree). */
const newsletterAction = () =>
  (
    import.meta.env?.VITE_MAILCHIMP_POST_URL ||
    import.meta.env?.VITE_MAILCHIMP_URL ||
    import.meta.env?.VITE_NEWSLETTER_ACTION ||
    import.meta.env?.VITE_FORMSPREE_NEWSLETTER ||
    ""
  ).trim();

export default function NewsletterStrip({ compact = false }) {
  const [email, setEmail] = useState("");
  const [regs, setRegs] = useState(true);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const url = newsletterAction();
    if (!url) {
      toast.message("Newsletter not configured", {
        description:
          "Set VITE_MAILCHIMP_POST_URL (Mailchimp form action) or VITE_NEWSLETTER_ACTION. Double opt-in is enforced by Mailchimp when connected.",
      });
      return;
    }
    setBusy(true);
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          regulation_updates: regs,
          _subject: "Oceanic DC Governance newsletter",
        }),
      });
      if (!r.ok) throw new Error("bad");
      toast.success("Check your inbox to confirm (double opt-in).");
      setEmail("");
    } catch {
      toast.error("Subscription request failed.");
    }
    setBusy(false);
  };

  return (
    <form
      onSubmit={submit}
      className={`flex flex-col gap-3 rounded-ds-xl border border-border bg-canvas-subtle p-4 md:flex-row md:items-end ${compact ? "" : "shadow-card"}`}
      data-tour="footer-newsletter"
      aria-label="Newsletter signup"
    >
      <div className="flex-1">
        <label htmlFor="nl-email" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-fg-tertiary">
          Subscribe for updates
        </label>
        <input
          id="nl-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@organization.org"
          className="w-full rounded-ds border border-border bg-surface px-3 py-2 text-sm focus:outline-none focus-visible:shadow-focus"
        />
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-xs text-fg-secondary md:pb-2">
        <input type="checkbox" checked={regs} onChange={(e) => setRegs(e.target.checked)} className="rounded border-border" />
        Also send regulation updates
      </label>
      <button
        type="submit"
        disabled={busy}
        className="rounded-ds bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover focus:outline-none focus-visible:shadow-focus disabled:opacity-50"
      >
        {busy ? "…" : "Subscribe"}
      </button>
    </form>
  );
}
