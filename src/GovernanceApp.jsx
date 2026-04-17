import React, { useState, useEffect, useMemo } from "react";
import CANDIDATE_SITES, { PLUME_DEFAULTS } from "./data/sites";
import SPECIES_DATA from "./data/species";
import { Badge } from "./components/UIComponents";
import TabIntro from "./components/TabIntro";
import DataWorkspace from "./DataWorkspace";
import DataSourcesSection from "./components/DataSourcesSection";
import AppFooter from "./components/AppFooter";
import ContactModal from "./components/ContactModal";
import FeedbackModal from "./components/FeedbackModal";
import WhatsNewModal from "./components/WhatsNewModal";
import NotificationBell from "./components/NotificationBell";
import OnboardingTour, { shouldAutoStartTour } from "./components/OnboardingTour";
import RegulationsPage from "./components/RegulationsPage";
import { PRIMARY_TABS, DATA_SUBTABS } from "./copy/tabCopy";
import { CHANGELOG } from "./copy/changelog";

export default function GovernanceApp() {
  const [primary, setPrimary] = useState("overview");
  const [dataSub, setDataSub] = useState("sites");
  const [selectedSite, setSelectedSite] = useState(CANDIDATE_SITES[0]);
  const [selectedSpecies, setSelectedSpecies] = useState(SPECIES_DATA[0]);
  const [plume, setPlume] = useState(PLUME_DEFAULTS);
  const [contactOpen, setContactOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [tourRun, setTourRun] = useState(false);

  const updatePlume = (key, value) => setPlume((p) => ({ ...p, [key]: value }));

  const activePrimary = useMemo(() => PRIMARY_TABS.find((t) => t.id === primary) || PRIMARY_TABS[0], [primary]);
  const activeDataSub = useMemo(() => DATA_SUBTABS.find((s) => s.id === dataSub) || DATA_SUBTABS[0], [dataSub]);

  useEffect(() => {
    if (shouldAutoStartTour()) setTourRun(true);
  }, []);

  const goData = (subId) => {
    setDataSub(subId);
    setPrimary("data");
  };

  const goRegulations = () => setPrimary("regulations");

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-fg">
      <OnboardingTour run={tourRun} onDone={() => setTourRun(false)} />

      <header className="sticky top-0 z-50 border-b border-border bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-ds-xl border border-border bg-canvas-subtle text-lg shadow-card" aria-hidden>
              🌊
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold tracking-tight text-fg md:text-base">Oceanic DC Governance</h1>
              <p className="hidden text-[11px] text-fg-tertiary sm:block">West Coast screening & regulation context</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Badge color="#16a34a">LIVE DATA</Badge>
            <Badge color="#0d9488">v0.5</Badge>
            <NotificationBell />
            <button
              type="button"
              onClick={() => setTourRun(true)}
              className="rounded-ds border border-border bg-canvas-subtle px-3 py-2 text-xs font-medium text-fg-secondary transition-colors duration-fast hover:bg-canvas-muted focus:outline-none focus-visible:shadow-focus"
              title="Start guided tour"
            >
              Tour
            </button>
            <button
              type="button"
              onClick={() => setWhatsNewOpen(true)}
              className="rounded-ds border border-border bg-canvas-subtle px-3 py-2 text-xs font-medium text-fg-secondary transition-colors duration-fast hover:bg-canvas-muted focus:outline-none focus-visible:shadow-focus"
              title="Changelog and release notes"
            >
              What’s new
            </button>
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="rounded-ds border border-border bg-canvas-subtle px-3 py-2 text-xs font-medium text-fg-secondary transition-colors duration-fast hover:bg-canvas-muted focus:outline-none focus-visible:shadow-focus"
              title="Rate this page"
            >
              Feedback
            </button>
          </div>
        </div>
        <nav className="border-t border-border bg-canvas-subtle px-2 md:px-6" aria-label="Primary sections">
          <div className="mx-auto flex max-w-content gap-1 overflow-x-auto py-1">
            {PRIMARY_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                data-tour={t.tourId}
                title={t.description}
                aria-current={primary === t.id ? "page" : undefined}
                onClick={() => setPrimary(t.id)}
                className={`flex shrink-0 items-center gap-2 rounded-ds px-3 py-2.5 text-xs font-medium transition-colors duration-fast focus:outline-none focus-visible:shadow-focus md:text-sm ${
                  primary === t.id ? "bg-surface text-fg shadow-card ring-1 ring-border" : "text-fg-secondary hover:bg-surface/80 hover:text-fg"
                }`}
              >
                <span aria-hidden>{t.icon}</span>
                <span className="whitespace-nowrap">{t.label}</span>
              </button>
            ))}
          </div>
        </nav>
        {primary === "data" && (
          <div className="border-t border-border bg-surface px-2 md:px-6" data-tour="data-subnav" aria-label="Data tools">
            <div className="mx-auto flex max-w-content gap-1 overflow-x-auto py-2" role="tablist">
              {DATA_SUBTABS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={dataSub === s.id}
                  title={s.description}
                  onClick={() => setDataSub(s.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-ds border px-3 py-2 text-xs transition-colors duration-fast focus:outline-none focus-visible:shadow-focus md:text-sm ${
                    dataSub === s.id ? "border-accent bg-accent-muted font-semibold text-fg" : "border-transparent bg-canvas-subtle text-fg-secondary hover:border-border hover:bg-canvas-muted"
                  }`}
                >
                  <span aria-hidden>{s.icon}</span>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      <main id="main-content" data-tour="app-main" className="mx-auto w-full max-w-content flex-1 px-4 py-6 transition-opacity duration-base md:px-8 md:py-8" tabIndex={-1}>
        {primary === "overview" && (
          <div className="animate-ds-fade-in">
            <TabIntro icon={activePrimary.icon} title={activePrimary.title} description={activePrimary.description} />
            <div className="mb-8 rounded-ds-xl border border-border bg-gradient-to-br from-canvas-subtle to-surface p-6 shadow-card md:p-8">
              <p className="mb-4 max-w-2xl text-sm text-fg-secondary">
                Jump into live environmental APIs and the regulations matrix. Data tools are under <strong className="font-medium text-fg">Data</strong>; binding thresholds and citations are under{" "}
                <strong className="font-medium text-fg">Regulations</strong>.
              </p>
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={goRegulations}
                  title={PRIMARY_TABS.find((t) => t.id === "regulations")?.description}
                  className="flex flex-col items-start rounded-ds-xl border border-accent/30 bg-accent-muted/40 p-4 text-left shadow-card transition-shadow duration-fast hover:shadow-card-hover focus:outline-none focus-visible:shadow-focus"
                >
                  <span className="mb-2 text-xl" aria-hidden>
                    ⚖
                  </span>
                  <span className="font-semibold text-fg">Regulations hub</span>
                  <span className="mt-1 text-xs text-fg-secondary">Search the full matrix, datacenter water context, live SST, and embedded governance site.</span>
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {DATA_SUBTABS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goData(s.id)}
                    title={s.description}
                    className="flex flex-col items-start rounded-ds-xl border border-border bg-surface p-4 text-left shadow-card transition-shadow duration-fast hover:shadow-card-hover focus:outline-none focus-visible:shadow-focus"
                  >
                    <span className="mb-2 text-xl" aria-hidden>
                      {s.icon}
                    </span>
                    <span className="font-semibold text-fg">{s.title}</span>
                    <span className="mt-1 text-xs text-fg-secondary">{s.description}</span>
                  </button>
                ))}
              </div>
            </div>
            <p className="mb-8 text-center text-sm text-fg-secondary">
              <a href="#site-newsletter" className="font-medium text-accent hover:underline">
                Subscribe for updates
              </a>{" "}
              (footer)
            </p>
          </div>
        )}

        {primary === "regulations" && (
          <div className="animate-ds-fade-in">
            <TabIntro icon={activePrimary.icon} title={activePrimary.title} description={activePrimary.description} />
            <RegulationsPage lat={selectedSite.lat} lng={selectedSite.lng} siteName={selectedSite.name} />
          </div>
        )}

        {primary === "data" && (
          <div className="animate-ds-fade-in">
            <TabIntro icon={activeDataSub.icon} title={activeDataSub.title} description={activeDataSub.description} />
            <DataWorkspace
              sub={dataSub}
              selectedSite={selectedSite}
              setSelectedSite={setSelectedSite}
              selectedSpecies={selectedSpecies}
              setSelectedSpecies={setSelectedSpecies}
              plume={plume}
              updatePlume={updatePlume}
            />
          </div>
        )}

        {primary === "sources" && (
          <div className="animate-ds-fade-in">
            <TabIntro icon={activePrimary.icon} title={activePrimary.title} description={activePrimary.description} />
            <DataSourcesSection title="Data sources & fact-check" className="mb-6" />
            <p className="text-sm text-fg-secondary">
              Live panels on the Sites view poll every few minutes and show <strong className="font-medium text-fg">Last updated</strong> with a warning when serving cached data.
            </p>
          </div>
        )}

        {primary === "updates" && (
          <div className="animate-ds-fade-in">
            <TabIntro icon={activePrimary.icon} title={activePrimary.title} description={activePrimary.description} />
            <div className="mb-8 rounded-ds-xl border border-border bg-surface p-6 shadow-card">
              <h2 className="mb-4 text-sm font-bold text-fg">Changelog</h2>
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
            <p className="text-sm text-fg-secondary">
              Regulation-related digests use the same signup in the{" "}
              <a href="#site-newsletter" className="font-medium text-accent hover:underline">
                footer
              </a>
              . Set <code className="font-mono text-xs">VITE_MAILCHIMP_POST_URL</code> for Mailchimp.
            </p>
          </div>
        )}

        {primary === "contact" && (
          <div className="animate-ds-fade-in">
            <TabIntro icon={activePrimary.icon} title={activePrimary.title} description={activePrimary.description} />
            <div className="grid gap-4 md:grid-cols-2">
              <div className="card p-6">
                <h2 className="mb-2 text-sm font-bold text-fg">Direct</h2>
                <p className="text-sm text-fg-secondary">
                  Email{" "}
                  <a href="mailto:governance@example.org" className="text-accent hover:underline">
                    governance@example.org
                  </a>
                </p>
                <p className="mt-2 text-sm text-fg-secondary">
                  Phone <a href="tel:+12065550123" className="text-accent hover:underline">+1 (206) 555-0123</a>
                </p>
                <div className="mt-4 flex gap-4 text-sm">
                  <a href="https://www.linkedin.com" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                    LinkedIn
                  </a>
                  <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                    Twitter / X
                  </a>
                </div>
                <button type="button" onClick={() => setContactOpen(true)} className="mt-6 rounded-ds bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover focus:outline-none focus-visible:shadow-focus">
                  Open contact form
                </button>
              </div>
              <div className="card p-6">
                <h2 className="mb-2 text-sm font-bold text-fg">Newsletter</h2>
                <p className="text-sm text-fg-secondary">
                  One signup form lives in the site footer so it is not repeated on every tab. Use the link below—double opt-in applies when Mailchimp (or your provider) is connected.
                </p>
                <a
                  href="#site-newsletter"
                  className="mt-4 inline-flex rounded-ds bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover focus:outline-none focus-visible:shadow-focus"
                >
                  Go to subscribe
                </a>
              </div>
            </div>
          </div>
        )}
      </main>

      <AppFooter onContact={() => setContactOpen(true)} onFeedback={() => setFeedbackOpen(true)} />

      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      <WhatsNewModal open={whatsNewOpen} onClose={() => setWhatsNewOpen(false)} />
    </div>
  );
}
