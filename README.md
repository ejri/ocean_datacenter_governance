# Oceanic Data Center Governance Platform

> West Coast Environmental Impact Assessment & Regulation for Oceanic Data Centers

## Quick Start

```bash
npm install
npm run dev     # → http://localhost:3000
npm run build   # production build
```

## Architecture

```
src/
├── main.jsx                    # React entry point
├── App.jsx                     # Main app — tab routing & layout
├── theme.js                    # Design tokens
├── data/
│   ├── index.js                # Barrel export
│   ├── species.js              # 6 focal species thermal thresholds (EPA Region 10)
│   ├── sites.js                # 5 candidate sites with risk ratings
│   ├── regulations.js          # 7 regulatory frameworks (US + Canada)
│   └── sources.js              # Data APIs, plume defaults, migration timing
└── components/
    ├── index.js                # Barrel export
    ├── GlobalStyles.jsx        # CSS injection
    ├── ui.jsx                  # GlowDot, Badge, RiskBadge
    ├── ThermalBar.jsx          # Thermal tolerance bar chart
    ├── PlumeCanvas.jsx         # Animated 2D plume simulation (Canvas API)
    ├── WestCoastMap.jsx        # SVG interactive map
    ├── RAGAssistant.jsx        # Claude-powered regulatory Q&A
    └── MigrationTimeline.jsx   # Salmon migration calendar + shifts
```

## Tech Stack

- **React 18** + **Vite 6** — UI + build
- **D3.js** — data visualization
- **Three.js** — future 3D plume viz
- **Claude API** — RAG assistant

### Production C-Track Architecture

```
React + Deck.gl → Rust/Axum API → Python/FastAPI ML → TimescaleDB + pgvector
ETL: NOAA ERDDAP, NANOOS, WCOFS, DART, SCIP, OBIS
```

## Features

1. **Site Explorer** — Interactive map, 5 sites, risk ratings, SST data, data source status
2. **Species Thresholds** — 6 species, thermal bars, comparative vulnerability
3. **Plume Simulator** — Animated 2D advection-diffusion with regulatory limit lines
4. **Regulatory Framework** — 7 regulations, binding/advisory status, gap analysis
5. **Migration Forecasting** — Calendar, shift rates, habitat loss projections, ML roadmap
6. **AI Assistant** — Claude RAG over regulatory + scientific corpus

## Future updates

- [ ] Restore a footer contact CTA (e.g. “Open contact form”)
- [ ] Restore a newsletter header label (e.g. “Subscribe for updates”)
- [ ] RAG: document search in the Document Library

## Data Sources

EPA Region 10 (2003), CCME, Canada Fisheries Act, NOAA CoastWatch, NANOOS, WCOFS, DART, DFO SCIP, OBIS, peer-reviewed literature.

## Licence

Code in this repository is licensed under the [GNU General Public License v3.0](LICENSE).
