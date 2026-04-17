import React from "react";
import { Link } from "react-router-dom";
import NewsletterBand from "./NewsletterBand";

export default function AppFooter({ onContact, onFeedback }) {
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto w-full max-w-content px-4 py-8 md:px-8">
        <div className="grid gap-8 md:grid-cols-2">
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
            {onFeedback ? (
              <button type="button" onClick={onFeedback} className="mt-2 block text-sm font-medium text-accent hover:underline">
                Send feedback
              </button>
            ) : null}
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-tertiary">About Project:</h3>
            <p className="text-sm leading-relaxed text-fg-secondary">
              Oceanic DC Governance offers West Coast environmental screening and regulatory context for oceanic data centers to support safer infrastructure decisions. Official feeds are listed under{" "}
              <Link to="/sources" className="font-medium text-accent hover:underline">
                Sources
              </Link>
              .
            </p>
          </div>
        </div>
        <div className="w-full">
          <NewsletterBand />
        </div>
      </div>
    </footer>
  );
}
