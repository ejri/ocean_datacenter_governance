import React, { useState, useEffect } from "react";

const PREFS = "odcg_notify_prefs";

export default function NotificationBell() {
  const [on, setOn] = useState(true);

  useEffect(() => {
    try {
      const v = localStorage.getItem(PREFS);
      if (v != null) setOn(JSON.parse(v));
    } catch {
      /* ignore */
    }
  }, []);

  const toggle = () => {
    const next = !on;
    setOn(next);
    try {
      localStorage.setItem(PREFS, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="relative rounded-ds p-2 text-fg-secondary hover:bg-canvas-subtle focus:outline-none focus-visible:shadow-focus"
      aria-pressed={on}
      aria-label={on ? "Regulation digest notifications on" : "Regulation digest notifications off"}
      title="Toggle regulation-update notifications (local preference)"
    >
      <span className="text-lg" aria-hidden>
        {on ? "🔔" : "🔕"}
      </span>
      {on && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-accent" aria-hidden />}
    </button>
  );
}
