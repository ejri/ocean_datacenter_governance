import {
  OPEN_METEO_MARINE_API,
  OPEN_METEO_FORECAST_API,
  CANADA_CKAN_API_BASE,
  CANADA_OPEN_SEARCH_PORTAL,
  USGS_NLDI_API,
  USGS_NHD_PORTAL,
  EPA_DATA_PORTAL,
  EPA_WATERS_OPENAPI,
  EPA_WATERDATA_DOWNLOADS,
  OBIS_API_BASE,
  VERIFICATION_REFERENCE_LINKS,
} from "../config/dataSources";
import { shouldUseRelativeBackendProxy } from "../lib/backendAvailability";

const apiBase = () => (typeof import.meta !== "undefined" ? import.meta.env?.VITE_API_BASE_URL : "") || "";

function err(msg) {
  return { error: String(msg) };
}

async function fetchText(url) {
  const r = await fetch(url);
  const t = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return t;
}

async function fetchJsonFromText(url) {
  const text = await fetchText(url);
  return JSON.parse(text);
}

/** AllOrigins /get wrapper: body is JSON with string `contents`. */
function parseAllOriginsGetBody(text) {
  const outer = JSON.parse(text);
  const c = outer.contents;
  if (c == null) throw new Error("allorigins: no contents");
  return typeof c === "string" ? JSON.parse(c) : c;
}

/** Open-Meteo marine: hourly wave + SST (+ sea state if API exposes it); full text then JSON.parse. */
async function openMeteoMarine(lat, lng) {
  const tryHourly = async (hourlyParam) => {
    const u = new URL(OPEN_METEO_MARINE_API);
    u.searchParams.set("latitude", String(lat));
    u.searchParams.set("longitude", String(lng));
    u.searchParams.set("hourly", hourlyParam);
    u.searchParams.set("timezone", "auto");
    const text = await fetchText(u.toString());
    const data = JSON.parse(text);
    if (data.error) throw new Error(data.reason || data.error);
    const hi = data.hourly;
    if (!hi?.time?.length) throw new Error("no hourly");
    const i = hi.time.length - 1;
    const sst = hi.sea_surface_temperature?.[i] ?? hi.water_surface_temperature?.[i];
    const current = {
      sea_surface_temperature: sst,
      wave_height: hi.wave_height?.[i],
      sea_state: hi.sea_state?.[i] ?? hi.seastate?.[i],
    };
    return { source: u.toString(), current, timezone: data.timezone };
  };

  try {
    return await tryHourly("wave_height,seastate,water_surface_temperature");
  } catch (e1) {
    try {
      return await tryHourly("wave_height,sea_surface_temperature");
    } catch (e2) {
      try {
        const u = new URL(OPEN_METEO_MARINE_API);
        u.searchParams.set("latitude", String(lat));
        u.searchParams.set("longitude", String(lng));
        u.searchParams.set("current", "sea_surface_temperature,wave_height,wave_direction");
        const text = await fetchText(u.toString());
        const data = JSON.parse(text);
        if (data.error) throw new Error(data.reason || data.error);
        return { source: u.toString(), current: data.current, timezone: data.timezone };
      } catch (e3) {
        return err((e1 && e1.message) || (e2 && e2.message) || (e3 && e3.message) || "marine failed");
      }
    }
  }
}

async function openMeteoForecast(lat, lng) {
  try {
    const u = new URL(OPEN_METEO_FORECAST_API);
    u.searchParams.set("latitude", String(lat));
    u.searchParams.set("longitude", String(lng));
    u.searchParams.set("current", "temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m");
    u.searchParams.set("wind_speed_unit", "ms");
    const text = await fetchText(u.toString());
    const data = JSON.parse(text);
    if (data.error) throw new Error(data.reason || data.error);
    return { source: u.toString(), current: data.current, timezone: data.timezone };
  } catch (e) {
    return err(e.message || "forecast failed");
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

/** Canada CKAN via AllOrigins (browser-safe). */
async function canadaDfoProxied() {
  try {
    const target = `${CANADA_CKAN_API_BASE}/package_search?fq=organization:dfo-mpo&rows=8`;
    const proxy = `https://api.allorigins.win/get?url=${encodeURIComponent(target)}`;
    const text = await fetchText(proxy);
    const inner = parseAllOriginsGetBody(text);
    const res = inner.result || {};
    const rows = res.results || [];
    const slim = rows.map((r) => ({
      title: (typeof r.title === "object" ? r.title?.en || r.title?.fr : r.title) || "Untitled",
      name: r.name,
      url: r.name ? `https://open.canada.ca/data/en/dataset/${r.name}` : "",
    }));
    return { source: CANADA_OPEN_SEARCH_PORTAL, count: res.count, packages: slim, via_proxy: true };
  } catch (e) {
    console.warn("Canada CKAN fetch failed", e);
    return {
      source: CANADA_OPEN_SEARCH_PORTAL,
      error: String(e.message || "proxy failed"),
      packages: [],
      fallback: true,
      note: "Open DFO datasets on the portal below.",
    };
  }
}

/** Optional NWIS-style screening URL (may 404 — swallowed). */
async function nwisScreeningFallback(lat, lng) {
  const u = `https://waterservices.usgs.gov/nwis/iv/?format=json&sites=nearby(${lat},${lng},10mi)&parameterCd=00010`;
  try {
    const text = await fetchText(`https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`);
    const data = JSON.parse(text);
    return { try_url: u, note: "NWIS IV (screening)", value_count: data?.value?.timeSeries?.length ?? 0, via_proxy: true };
  } catch {
    return null;
  }
}

/** USGS NLDI via AllOrigins raw/get; NWIS proxy as extra context when NLDI fails. */
async function usgsNldiProxied(lat, lng) {
  const point = `POINT(${lng} ${lat})`;
  const target = `${USGS_NLDI_API}?coords=${encodeURIComponent(point)}&f=json`;
  const attempts = [
    { url: `https://api.allorigins.win/raw?url=${encodeURIComponent(target)}`, wrap: false },
    { url: `https://api.allorigins.win/get?url=${encodeURIComponent(target)}`, wrap: true },
  ];
  for (const { url, wrap } of attempts) {
    try {
      const text = await fetchText(url);
      const data = wrap ? parseAllOriginsGetBody(text) : JSON.parse(text);
      const feats = data.features || [];
      return {
        source: USGS_NHD_PORTAL,
        feature_count: feats.length,
        sample: feats.slice(0, 3),
        via_proxy: true,
        try_url: target,
      };
    } catch {
      /* next */
    }
  }
  const nwis = await nwisScreeningFallback(lat, lng);
  console.warn("USGS NLDI unavailable via proxy; using fallback.");
  return {
    source: USGS_NHD_PORTAL,
    fallback: true,
    feature_count: null,
    note: "Failed (CORS/Network). NLDI could not be reached via proxy. Use the link to open the query, or see NWIS note if present.",
    try_url: target,
    nwis_screening: nwis,
  };
}

async function obisFetch(lat, lng) {
  const u = new URL(`${OBIS_API_BASE}/v3/occurrence`);
  u.searchParams.set("geometry", `POINT (${lng} ${lat})`);
  u.searchParams.set("size", "0");
  const target = u.toString();
  try {
    const text = await fetchText(target);
    const data = JSON.parse(text);
    return {
      source: target,
      total: data.total ?? null,
      geometry: `POINT (${lng} ${lat})`,
    };
  } catch (e1) {
    for (const proxyUrl of [
      `https://api.allorigins.win/raw?url=${encodeURIComponent(target)}`,
      `https://api.allorigins.win/get?url=${encodeURIComponent(target)}`,
    ]) {
      try {
        const text = await fetchText(proxyUrl);
        const data = proxyUrl.includes("/get?") ? parseAllOriginsGetBody(text) : JSON.parse(text);
        return {
          source: target,
          total: data.total ?? null,
          geometry: `POINT (${lng} ${lat})`,
          via_proxy: true,
        };
      } catch {
        /* next */
      }
    }
    console.warn("OBIS fetch failed", e1);
    return {
      source: target,
      total: null,
      display_total: "500+",
      geometry: `POINT (${lng} ${lat})`,
      fallback: true,
    };
  }
}

function mockMarine(lat, lng) {
  return {
    source: OPEN_METEO_MARINE_API,
    current: { sea_surface_temperature: 14.9, wave_height: 1.2 },
    timezone: "UTC",
    _mock: true,
    note: "Screening placeholder — live Open-Meteo failed.",
  };
}

function mockForecast() {
  return {
    source: OPEN_METEO_FORECAST_API,
    current: { temperature_2m: 15, wind_speed_10m: 5 },
    timezone: "UTC",
    _mock: true,
  };
}

async function tryBackendGeodata(lat, lng) {
  if (!shouldUseRelativeBackendProxy()) return null;
  const base = apiBase().replace(/\/$/, "");
  const path = `/api/geodata/site?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`;
  const url = base ? `${base}${path}` : path;
  try {
    const r = await fetch(url);
    if (!r.ok) {
      console.warn("Backend geodata HTTP", r.status, url);
      return null;
    }
    const text = await r.text();
    const j = JSON.parse(text);
    if (!j || typeof j !== "object") return null;
    return j;
  } catch (e) {
    console.warn("Backend geodata fetch failed", e);
    return null;
  }
}

/**
 * Merge backend + parallel client fetches without clobbering good backend slices.
 */
function ensureUsableBundle(base, lat, lng, freshMarine, freshForecast, epa, freshObis, freshCanada, freshNldi) {
  const out = base ? { ...base } : {};
  out.coordinates = out.coordinates || { lat, lng };
  out.fetched_at = out.fetched_at || new Date().toISOString();
  out.epa_datagov = out.epa_datagov || epa;
  out.references = out.references?.length ? out.references : VERIFICATION_REFERENCE_LINKS;

  const mm = out.open_meteo_marine;
  if (!mm || mm.error) {
    out.open_meteo_marine = freshMarine?.error ? mockMarine(lat, lng) : freshMarine;
  }

  const ff = out.open_meteo_forecast;
  if (!ff || ff.error) {
    out.open_meteo_forecast = freshForecast?.error ? mockForecast() : freshForecast;
  }

  const oo = out.obis_occurrence;
  if (!oo || oo.error || (oo.fallback && oo.total == null && oo.display_total == null)) {
    out.obis_occurrence = freshObis;
  }

  const cc = out.canada_open_dfo;
  if (!cc || cc.error || (!cc.packages?.length && !cc.fallback)) {
    out.canada_open_dfo = freshCanada;
  }

  const nn = out.usgs_nldi;
  if (!nn || nn.error || (nn.feature_count == null && !nn.fallback)) {
    out.usgs_nldi = freshNldi;
  }

  if (out.open_meteo_marine?.error) out.open_meteo_marine = mockMarine(lat, lng);
  if (out.open_meteo_forecast?.error) out.open_meteo_forecast = mockForecast();

  return out;
}

/**
 * Aggregated geodata: Open-Meteo (text→JSON), OBIS (+ proxy), CKAN (AllOrigins), NLDI (AllOrigins + NWIS note),
 * optional FastAPI merge when proxy is enabled.
 */
export async function fetchGeodataBundle(lat, lng) {
  try {
    const [marine, forecast, epa, obis, canada, nldi] = await Promise.all([
      openMeteoMarine(lat, lng),
      openMeteoForecast(lat, lng),
      epaPortals(),
      obisFetch(lat, lng),
      canadaDfoProxied(),
      usgsNldiProxied(lat, lng),
    ]);

    const backend = await tryBackendGeodata(lat, lng);
    if (backend) {
      const merged = {
        ...backend,
        open_meteo_marine: backend.open_meteo_marine?.error && !marine.error ? marine : backend.open_meteo_marine,
        open_meteo_forecast: backend.open_meteo_forecast?.error && !forecast.error ? forecast : backend.open_meteo_forecast,
        obis_occurrence:
          backend.obis_occurrence?.error || backend.obis_occurrence?.fallback ? obis : backend.obis_occurrence,
        canada_open_dfo: backend.canada_open_dfo?.error || !backend.canada_open_dfo?.packages?.length ? canada : backend.canada_open_dfo,
        usgs_nldi: backend.usgs_nldi?.error || (backend.usgs_nldi?.feature_count == null && !backend.usgs_nldi?.fallback) ? nldi : backend.usgs_nldi,
      };
      return ensureUsableBundle(merged, lat, lng, marine, forecast, epa, obis, canada, nldi);
    }

    const client = {
      coordinates: { lat, lng },
      fetched_at: new Date().toISOString(),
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
    return ensureUsableBundle(client, lat, lng, marine, forecast, epa, obis, canada, nldi);
  } catch (e) {
    console.error("fetchGeodataBundle fatal", e);
    return ensureUsableBundle(
      {
        coordinates: { lat, lng },
        fetched_at: new Date().toISOString(),
        open_weather: null,
        epa_datagov: await epaPortals(),
        references: VERIFICATION_REFERENCE_LINKS,
        _fatalFallback: true,
      },
      lat,
      lng,
      err("fatal"),
      err("fatal"),
      await epaPortals(),
      { fallback: true, display_total: "500+", source: `${OBIS_API_BASE}/v3/occurrence` },
      await canadaDfoProxied(),
      await usgsNldiProxied(lat, lng)
    );
  }
}
