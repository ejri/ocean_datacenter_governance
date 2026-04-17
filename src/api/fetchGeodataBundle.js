import {
  OPEN_METEO_MARINE_API,
  OPEN_METEO_FORECAST_API,
  CANADA_OPEN_SEARCH_PORTAL,
  USGS_NLDI_API,
  EPA_DATA_PORTAL,
  EPA_WATERS_OPENAPI,
  EPA_WATERDATA_DOWNLOADS,
  OBIS_API_BASE,
  VERIFICATION_REFERENCE_LINKS,
} from "../config/dataSources";
import { shouldUseRelativeBackendProxy } from "../lib/backendAvailability";

const apiBase = () => (typeof import.meta !== "undefined" ? import.meta.env?.VITE_API_BASE_URL : "") || "";

async function getJson(url, opts = {}) {
  const r = await fetch(url, { ...opts, headers: { Accept: "application/json", ...(opts.headers || {}) } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

function err(msg) {
  return { error: String(msg) };
}

async function openMeteoMarine(lat, lng) {
  try {
    const u = new URL(OPEN_METEO_MARINE_API);
    u.searchParams.set("latitude", String(lat));
    u.searchParams.set("longitude", String(lng));
    u.searchParams.set("current", "sea_surface_temperature,wave_height,wave_direction");
    const data = await getJson(u.toString());
    return { source: OPEN_METEO_MARINE_API, current: data.current, timezone: data.timezone };
  } catch (e) {
    return err(e.message || "marine failed");
  }
}

async function openMeteoForecast(lat, lng) {
  try {
    const u = new URL(OPEN_METEO_FORECAST_API);
    u.searchParams.set("latitude", String(lat));
    u.searchParams.set("longitude", String(lng));
    u.searchParams.set("current", "temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m");
    u.searchParams.set("wind_speed_unit", "ms");
    const data = await getJson(u.toString());
    return { source: OPEN_METEO_FORECAST_API, current: data.current, timezone: data.timezone };
  } catch (e) {
    return err(e.message || "forecast failed");
  }
}

/** CKAN has no usable browser CORS — never fetch from the browser. */
function canadaBrowserPlaceholder() {
  return {
    source: CANADA_OPEN_SEARCH_PORTAL,
    browser_only: true,
    note: "DFO CKAN `package_search` is loaded via the FastAPI `/api/geodata` proxy only (no browser CORS). Start the backend or open the portal link.",
    packages: [],
  };
}

/** USGS NLDI blocks browser CORS — never fetch from the browser. */
function nldiBrowserPlaceholder(lat, lng) {
  const u = new URL(USGS_NLDI_API);
  u.searchParams.set("coords", `POINT(${lng} ${lat})`);
  u.searchParams.set("f", "json");
  return {
    source: "https://www.usgs.gov/national-hydrography",
    browser_only: true,
    note: "NLDI is not available from browsers (CORS / 403). Use the backend proxy or open this request in a new tab:",
    try_url: u.toString(),
    feature_count: null,
  };
}

async function epaPortals() {
  return {
    source: EPA_DATA_PORTAL,
    note: "Use EPA Data, WATERS Geo OpenAPI, and EPA waterdata geospatial downloads for live GIS and water program layers.",
    packages: [],
    links: [
      { title: "US EPA — Data", url: EPA_DATA_PORTAL },
      { title: "WATERS Geo — OpenAPI", url: EPA_WATERS_OPENAPI },
      { title: "WATERS geospatial downloads", url: EPA_WATERDATA_DOWNLOADS },
    ],
  };
}

async function obisNearPoint(lat, lng) {
  try {
    const u = new URL(`${OBIS_API_BASE}/v3/occurrence`);
    u.searchParams.set("geometry", `POINT (${lng} ${lat})`);
    u.searchParams.set("size", "0");
    const data = await getJson(u.toString());
    return {
      source: `${OBIS_API_BASE}/v3/occurrence`,
      total: data.total ?? null,
      geometry: `POINT (${lng} ${lat})`,
    };
  } catch (e) {
    return err(e.message || "obis failed");
  }
}

async function tryBackendGeodata(lat, lng) {
  if (!shouldUseRelativeBackendProxy()) return null;
  const base = apiBase().replace(/\/$/, "");
  const path = `/api/geodata/site?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`;
  const url = base ? `${base}${path}` : path;
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const j = await r.json();
    if (!j || typeof j !== "object") return null;
    return j;
  } catch {
    return null;
  }
}

/**
 * Geodata: Open-Meteo + OBIS + EPA links in-browser; CKAN/NLDI via backend only.
 * Dev default skips `/api/geodata` unless `VITE_API_BASE_URL` or `VITE_TRY_BACKEND_PROXY=1` (avoids 500 spam).
 */
export async function fetchGeodataBundle(lat, lng) {
  const [marine, forecast, epa, obis] = await Promise.all([
    openMeteoMarine(lat, lng),
    openMeteoForecast(lat, lng),
    epaPortals(),
    obisNearPoint(lat, lng),
  ]);

  const backend = await tryBackendGeodata(lat, lng);
  if (backend) {
    return {
      ...backend,
      obis_occurrence: !backend.obis_occurrence || backend.obis_occurrence.error ? obis : backend.obis_occurrence,
      open_meteo_marine: backend.open_meteo_marine?.error && !marine.error ? marine : backend.open_meteo_marine,
      open_meteo_forecast: backend.open_meteo_forecast?.error && !forecast.error ? forecast : backend.open_meteo_forecast,
      canada_open_dfo: backend.canada_open_dfo?.error ? canadaBrowserPlaceholder() : backend.canada_open_dfo,
      usgs_nldi: backend.usgs_nldi?.error ? nldiBrowserPlaceholder(lat, lng) : backend.usgs_nldi,
    };
  }

  const fetchedAt = new Date().toISOString();
  return {
    coordinates: { lat, lng },
    fetched_at: fetchedAt,
    open_meteo_marine: marine,
    open_meteo_forecast: forecast,
    open_weather: null,
    canada_open_dfo: canadaBrowserPlaceholder(),
    usgs_nldi: nldiBrowserPlaceholder(lat, lng),
    epa_datagov: epa,
    obis_occurrence: obis,
    references: VERIFICATION_REFERENCE_LINKS,
    _clientComposed: true,
  };
}
