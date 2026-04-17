import React from "react";
import CANDIDATE_SITES, { DATA_SOURCES } from "../data/sites";

const EXTRA = [
  { name: "Open Government (Canada) — DFO", url: "https://search.open.canada.ca/opendata/?owner_org=dfo-mpo" },
  { name: "US EPA — Data", url: "https://www.epa.gov/data" },
  { name: "WATERS Geo OpenAPI", url: "https://watersgeo.epa.gov/openapi/waters/" },
  { name: "USGS — National Hydrography", url: "https://www.usgs.gov/national-hydrography" },
  { name: "USGS — Watershed Boundary Dataset", url: "https://www.usgs.gov/national-hydrography/watershed-boundary-dataset" },
  { name: "USGS — 3D Elevation Program", url: "https://www.usgs.gov/3d-elevation-program" },
  { name: "Open-Meteo", url: "https://open-meteo.com/" },
  { name: "OpenWeatherMap", url: "https://openweathermap.org/api" },
];

export default function DataSourcesSection({ title = "Verify against primary sources", className = "" }) {
  return (
    <section
      className={`rounded-ds-xl border border-border bg-canvas-subtle p-4 ${className}`}
      aria-labelledby="data-sources-heading"
    >
      <h2 id="data-sources-heading" className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-tertiary">
        {title}
      </h2>
      <p className="mb-3 text-xs text-fg-secondary">
        Cross-check screening values and API summaries on the official sites below. Live panels show “Last updated” and fall back to cached data when offline.
      </p>
      <ul className="mb-3 grid gap-2 sm:grid-cols-2">
        {DATA_SOURCES.map((ds) => (
          <li key={ds.name} className="flex items-start justify-between gap-2 rounded-ds border border-border bg-surface px-3 py-2 text-xs">
            <span className="font-medium text-fg">{ds.name}</span>
            <a href={ds.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-accent hover:underline">
              Open
            </a>
          </li>
        ))}
      </ul>
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {EXTRA.map((e) => (
          <li key={e.url}>
            <a href={e.url} target="_blank" rel="noopener noreferrer" className="text-xs text-accent hover:text-accent-hover hover:underline">
              {e.name}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[10px] text-fg-tertiary">Site coordinates in this app are representative points for {CANDIDATE_SITES.length} candidate areas.</p>
    </section>
  );
}
