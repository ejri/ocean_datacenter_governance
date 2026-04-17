import React from "react";
import { Link } from "react-router-dom";
import { DATA_FEED_API_COUNT } from "../config/dataSources";
import NewsletterBand from "./NewsletterBand";

export default function AppFooter({ onContact, onFeedback }) {
  return (
    <footer className="mt-auto flex flex-col border-t border-border bg-surface">
      <div className="mx-auto w-full max-w-content px-4 py-8 md:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-tertiary">Contact</h3>
            <p className="text-sm text-fg-secondary">
              Email:{" "}
              <a href="mailto:governance@example.org" className="text-accent hover:underline">
                governance@example.org
              </a>
            </p>
            <p className="mt-1 text-sm text-fg-secondary">
              Phone:{" "}
              <a href="tel:+12065550123" className="text-accent hover:underline">
                +1 (206) 555-0123
              </a>
            </p>
            <div className="mt-3 flex gap-3 text-sm">
              <a href="https://www.linkedin.com" target="_blank" rel="noopener noreferrer" className="text-fg-secondary hover:text-accent">
                LinkedIn
              </a>
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="text-fg-secondary hover:text-accent">
                Twitter / X
              </a>
            </div>
            <button type="button" onClick={onContact} className="mt-3 text-sm font-medium text-accent hover:underline">
              Open contact form
            </button>
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-tertiary">Product</h3>
            <ul className="space-y-2 text-sm text-fg-secondary">
              <li>
                <Link to="/sources" className="hover:text-accent">
                  Data Sources ({DATA_FEED_API_COUNT} APIs)
                </Link>
              </li>
              <li>
                <Link to="/design" className="hover:text-accent">
                  Design system preview
                </Link>
              </li>
              <li>
                <button type="button" onClick={onFeedback} className="text-left hover:text-accent">
                  Rate this page
                </button>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-tertiary">About</h3>
            <p className="text-sm leading-relaxed text-fg-secondary">
              Oceanic DC Governance — West Coast environmental screening and regulation context for oceanic data centers. Z-Track (environmental) + C-Track (technical).
            </p>
          </div>
        </div>
        <p className="mt-8 border-t border-border pt-6 text-center text-[11px] text-fg-tertiary">
          Data references: NOAA, EPA, DFO, CCME, NANOOS, OBIS — verify on official portals.
        </p>
      </div>
      <NewsletterBand />
    </footer>
  );
}
