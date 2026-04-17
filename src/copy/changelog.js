export const CHANGELOG = [
  {
    version: "0.5.0",
    date: "2026-03-27",
    items: [
      "TanStack Query for geodata caching/polling; client-side Open-Meteo + OBIS + CKAN + USGS when backend unavailable.",
      "Central API URL registry (src/config/dataSources.js) — no scattered hardcoded endpoints in UI.",
      "Regulations tab: searchable matrix, datacenter water subsection, live SST strip, iframe to oceanic-datacenters-governance.netlify.app.",
      "EmailJS contact option; Mailchimp POST URL for newsletter.",
    ],
  },
  {
    version: "0.4.0",
    date: "2026-03-27",
    items: [
      "Full UI redesign: light design system (Linear/Notion-inspired), Tailwind, mobile-first layout.",
      "New navigation: Overview, Data, Sources, Updates, Contact with clearer IA.",
      "Live geodata: polling, last-updated badge, and offline cache for API resilience.",
      "Contact form, newsletter signup hooks, feedback capture, notifications prefs, and onboarding tour.",
    ],
  },
  {
    version: "0.3.0",
    date: "2026-03",
    items: ["FastAPI backend integration", "Document library", "Geodata aggregation endpoint"],
  },
];
