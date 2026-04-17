import {
  OPEN_METEO_MARINE_API,
  OPEN_METEO_FORECAST_API,
  CANADA_CKAN_API_BASE,
  CANADA_OPEN_SEARCH_PORTAL,
  USGS_NLDI_API,
  EPA_DATA_PORTAL,
  EPA_WATERS_OPENAPI,
  EPA_WATERDATA_DOWNLOADS,
  OBIS_API_BASE,
  VERIFICATION_REFERENCE_LINKS,
} from "../config/dataSources";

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
    const data = await getJson(u.toString());
    return { source: OPEN_METEO_FORECAST_API, current: data.current, timezone: data.timezone };
  } catch (e) {
    return err(e.message || "forecast failed");
  }
}

async function canadaDfo() {
  try {
    const u = new URL(`${CANADA_CKAN_API_BASE}/package_search`);
    u.searchParams.set("fq", "organization:dfo-mpo");
    u.searchParams.set("rows", "8");
    const data = await getJson(u.toString());
    const res = data.result || {};
    const rows = res.results || [];
    const slim = rows.map((r) => ({
      title: (typeof r.title === "object" ? r.title?.en || r.title?.fr : r.title) || "Untitled",
      name: r.name,
      url: r.name ? `https://open.canada.ca/data/en/dataset/${r.name}` : "",
    }));
    return { source: CANADA_OPEN_SEARCH_PORTAL, count: res.count, packages: slim };
  } catch (e) {
    return err(e.message || "ckan failed");
  }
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

async function usgsNldi(lat, lng) {
  try {
    const u = new URL(USGS_NLDI_API);
    u.searchParams.set("coords", `POINT(${lng} ${lat})`);
    u.searchParams.set("f", "json");
    const data = await getJson(u.toString());
    const feats = data.features || [];
    return { source: "https://www.usgs.gov/national-hydrography", feature_count: feats.length, sample: feats.slice(0, 3) };
  } catch (e) {
    return err(e.message || "nldi failed");
  }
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

async function fetchBackendBundle(lat, lng) {
  const base = apiBase().replace(/\/$/, "");
  const path = `${base}/api/geodata/site?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`;
  const url = base ? path : `/api/geodata/site?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  if (j && typeof j === "object" && !j.obis_occurrence) {
    j.obis_occurrence = await obisNearPoint(lat, lng);
  }
  return j;
}

/**
 * Aggregated environmental bundle (same shape as FastAPI GeodataSiteResponse + obis_occurrence).
 * Tries backend/proxy first when available; otherwise composes live calls in the browser.
 */
export async function fetchGeodataBundle(lat, lng) {
  const useBackendFirst = true;
  if (useBackendFirst) {
    try {
      const j = await fetchBackendBundle(lat, lng);
      if (j && typeof j === "object") return j;
    } catch {
      /* fall through to client compose */
    }
  }

  const [marine, forecast, canada, epa, nldi, obis] = await Promise.all([
    openMeteoMarine(lat, lng),
    openMeteoForecast(lat, lng),
    canadaDfo(),
    epaPortals(),
    usgsNldi(lat, lng),
    obisNearPoint(lat, lng),
  ]);

  const fetchedAt = new Date().toISOString();
  return {
    coordinates: { lat, lng },
    fetched_at: fetchedAt,
    open_meteo_marine: marine,
    open_meteo_forecast: forecast,
    open_weather: null,
    canada_open_dfo: canada,
    usgs_nldi: nldi,
    epa_datagov: epa,
    obis_occurrence: obis,
    references: VERIFICATION_REFERENCE_LINKS,
    _clientComposed: true,
  };
}
