import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { toast } from "sonner";

const newsletterAction = () =>
  (
    import.meta.env?.VITE_MAILCHIMP_POST_URL ||
    import.meta.env?.VITE_MAILCHIMP_URL ||
    import.meta.env?.VITE_NEWSLETTER_ACTION ||
    import.meta.env?.VITE_FORMSPREE_NEWSLETTER ||
    ""
  ).trim();

const NewsletterContext = createContext(null);

export function NewsletterProvider({ children }) {
  const [email, setEmail] = useState("");
  const [regUpdates, setRegUpdates] = useState(true);
  const [busy, setBusy] = useState(false);

  const submit = useCallback(
    async (e) => {
      e?.preventDefault?.();
      const url = newsletterAction();
      if (!url) {
        toast.message("Newsletter not configured", {
          description: "Set VITE_MAILCHIMP_POST_URL (or VITE_NEWSLETTER_ACTION). Double opt-in applies when your provider is connected.",
        });
        return;
      }
      if (!email.trim()) {
        toast.error("Enter your email.");
        return;
      }
      setBusy(true);
      try {
        const r = await fetch(url, {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim(),
            regulation_updates: regUpdates,
            _subject: "Oceanic DC Governance newsletter",
          }),
        });
        if (!r.ok) throw new Error("bad");
        toast.success("Check your inbox to confirm (double opt-in).");
        setEmail("");
        setRegUpdates(true);
      } catch (err) {
        console.error("Newsletter submit", err);
        toast.error("Subscription request failed.");
      }
      setBusy(false);
    },
    [email, regUpdates]
  );

  const value = useMemo(
    () => ({
      email,
      setEmail,
      regUpdates,
      setRegUpdates,
      busy,
      submit,
    }),
    [email, regUpdates, busy, submit]
  );

  return <NewsletterContext.Provider value={value}>{children}</NewsletterContext.Provider>;
}

export function useNewsletter() {
  const v = useContext(NewsletterContext);
  if (!v) throw new Error("useNewsletter must be used within NewsletterProvider");
  return v;
}
