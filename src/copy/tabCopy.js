/** Plain-English tab intros for accessibility + onboarding (matches design system UX). */
export const PRIMARY_TABS = [
  {
    id: "overview",
    label: "Overview",
    short: "Home",
    icon: "⌂",
    title: "Overview",
    description: "See what this platform covers, subscribe for updates, and jump into the tools you need.",
    tourId: "nav-overview",
  },
  {
    id: "data",
    label: "Data",
    short: "Data",
    icon: "◧",
    title: "Environmental data",
    description: "Explore candidate sites, species thermal limits, plume screening, laws, migration context, your document library, and the AI assistant.",
    tourId: "nav-data",
  },
  {
    id: "sources",
    label: "Sources",
    short: "Sources",
    icon: "✓",
    title: "Data sources & verification",
    description: "Official portals and APIs behind the numbers—open each link to fact-check against primary sources.",
    tourId: "nav-sources",
  },
  {
    id: "updates",
    label: "Updates",
    short: "Updates",
    icon: "◆",
    title: "What’s new",
    description: "Product updates and where regulation-related digests will appear once you connect a newsletter provider.",
    tourId: "nav-updates",
  },
  {
    id: "contact",
    label: "Contact",
    short: "Contact",
    icon: "✉",
    title: "Contact",
    description: "Reach the team, open the contact form, and find social links.",
    tourId: "nav-contact",
  },
];

export const DATA_SUBTABS = [
  { id: "sites", label: "Sites", icon: "🗺", title: "Site explorer", description: "Pick a West Coast candidate location, see screening SST bands, risks, and live geodata for that point." },
  { id: "species", label: "Species", icon: "🐟", title: "Species thresholds", description: "Thermal tolerance bands and literature-backed notes for focal species and habitats." },
  { id: "plume", label: "Plume", icon: "🌡", title: "Plume simulator", description: "Screening-grade 2D thermal field—tune power, ΔT, current, and depth; not a permit model." },
  { id: "regulation", label: "Laws", icon: "⚖", title: "Regulatory framework", description: "US and Canada instruments that govern thermal stress in receiving waters, with cited gaps." },
  { id: "migration", label: "Migration", icon: "📊", title: "Migration & habitat", description: "Timing grid and habitat-loss references used in regional planning discussions." },
  { id: "documents", label: "Library", icon: "📄", title: "Document library", description: "Upload PDFs and URLs for chunking and search—requires the FastAPI backend and Elasticsearch stack." },
  { id: "rag", label: "Assistant", icon: "🤖", title: "AI assistant", description: "Ask questions; the backend agent searches your indexed documents and vetted web sources." },
];
