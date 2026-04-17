import React, { useEffect, useState, useCallback, useRef } from "react";
import THEME from "../theme";
import { GlowDot } from "./UIComponents";

const apiBase = () => (typeof import.meta !== "undefined" ? import.meta.env?.VITE_API_BASE_URL : "") || "";

function cacheKey(lat, lng) {
  return `odcg_geodata_${lat.toFixed(4)}_${lng.toFixed(4)}`;
}

function fmtTemp(v) {
  if (v == null || Number.isNaN(v)) return "—";
  return `${Number(v).toFixed(1)}°C`;
}

export default function LiveDataPanel({ lat, lng, siteName, pollMinutes = 8 }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastOkAt, setLastOkAt] = useState(null);
  const [fromCache, setFromCache] = useState(false);
  const pollRef = useRef(null);

  const load = useCallback(async (opts = { silent: false }) => {
    if (!opts.silent) setLoading(true);
    setErr("");
    const url = apiBase() ? `${apiBase()}/api/geodata/site?lat=${lat}&lng=${lng}` : `/api/geodata/site?lat=${lat}&lng=${lng}`;
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const json = await r.json();
      setData(json);
      setFromCache(false);
      const now = new Date().toISOString();
      setLastOkAt(now);
      try {
        localStorage.setItem(cacheKey(lat, lng), JSON.stringify({ at: now, payload: json }));
      } catch {
        /* ignore quota */
      }
    } catch (e) {
      try {
        const raw = localStorage.getItem(cacheKey(lat, lng));
        if (raw) {
          const { at, payload } = JSON.parse(raw);
          setData(payload);
          setFromCache(true);
          setLastOkAt(at);
          setErr("Live fetch failed — showing cached snapshot.");
        } else {
          setData(null);
          setErr(e.message || "Failed to load live geodata");
        }
      } catch {
        setData(null);
        setErr(e.message || "Failed to load live geodata");
      }
    } finally {
      if (!opts.silent) setLoading(false);
    }
  }, [lat, lng]);

  useEffect(() => {
    load({ silent: false });
  }, [load]);

  useEffect(() => {
    const ms = Math.min(Math.max(pollMinutes, 5), 15) * 60 * 1000;
    pollRef.current = window.setInterval(() => load({ silent: true }), ms);
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, [load, pollMinutes]);

  const marine = data?.open_meteo_marine;
  const forecast = data?.open_meteo_forecast;
  const owm = data?.open_weather;
  const canada = data?.canada_open_dfo;
  const nldi = data?.usgs_nldi;
  const epa = data?.epa_datagov;

  return (
    <div
      className="rounded-ds-xl border border-border bg-surface p-4 shadow-card transition-shadow duration-base hover:shadow-card-hover"
      role="region"
      aria-label="Live geodata for selected coordinates"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-accent">
          Live geodata — {siteName || `${lat.toFixed(2)}, ${lng.toFixed(2)}`}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {lastOkAt && (
            <span className="rounded-full border border-border bg-canvas-subtle px-2 py-0.5 text-[10px] font-medium text-fg-secondary" title="Last successful refresh">
              Last updated: {new Date(lastOkAt).toLocaleString()}
            </span>
          )}
          <button
            type="button"
            onClick={() => load({ silent: false })}
            disabled={loading}
            className="rounded-ds border border-border bg-canvas-subtle px-2.5 py-1 text-xs font-medium text-fg-secondary transition-colors duration-fast hover:bg-canvas-muted focus:outline-none focus-visible:shadow-focus disabled:cursor-wait"
          >
            Refresh
          </button>
        </div>
      </div>
      {fromCache && err && (
        <div className="mb-2 rounded-ds border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-fg" role="status">
          {err}
        </div>
      )}
      {!fromCache && err && (
        <div className="mb-2 text-xs text-danger" role="alert">
          {err} (start the FastAPI backend and use the Vite proxy, or set VITE_API_BASE_URL.)
        </div>
      )}
      {loading && !data && <div className="text-sm text-fg-tertiary">Loading Open-Meteo, CKAN, USGS…</div>}
      {data && (
        <div className="flex flex-col gap-3 text-xs">
          <div className="rounded-ds border border-border bg-canvas-subtle p-3">
            <div className="mb-1 font-semibold text-fg">Open-Meteo (marine)</div>
            {marine?.error ? <span className="text-danger">{marine.error}</span> : (
              <div className="text-fg-secondary">
                SST: {fmtTemp(marine?.current?.sea_surface_temperature)} · Wave: {marine?.current?.wave_height != null ? `${marine.current.wave_height} m` : "—"}
              </div>
            )}
          </div>
          <div className="rounded-ds border border-border bg-canvas-subtle p-3">
            <div className="mb-1 font-semibold text-fg">Open-Meteo (atmosphere)</div>
            {forecast?.error ? <span className="text-danger">{forecast.error}</span> : (
              <div className="text-fg-secondary">
                Air: {fmtTemp(forecast?.current?.temperature_2m)} · Wind: {forecast?.current?.wind_speed_10m != null ? `${forecast.current.wind_speed_10m} m/s` : "—"}
              </div>
            )}
          </div>
          {owm && (
            <div className="rounded-ds border border-border bg-canvas-subtle p-3">
              <div className="mb-1 font-semibold text-fg">OpenWeatherMap</div>
              {owm.error ? <span className="text-fg-tertiary">Set OPENWEATHER_API_KEY on the backend.</span> : (
                <div className="text-fg-secondary">
                  {owm.name}: {fmtTemp(owm.main?.temp)} · {owm.weather?.[0]?.description || ""}
                </div>
              )}
            </div>
          )}
          <div className="rounded-ds border border-border bg-canvas-subtle p-3">
            <div className="mb-1 font-semibold text-fg">Canada Open Data (DFO)</div>
            {canada?.error ? <span className="text-danger">{canada.error}</span> : (
              <ul className="m-0 list-disc space-y-1 pl-4 text-fg-secondary">
                {(canada?.packages || []).slice(0, 5).map((p) => (
                  <li key={p.name}>
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:text-accent-hover underline-offset-2 hover:underline">
                      {p.title}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-ds border border-border bg-canvas-subtle p-3">
            <div className="mb-1 font-semibold text-fg">USGS NLDI (hydrography links)</div>
            {nldi?.error ? <span className="text-danger">{nldi.error}</span> : (
              <div className="text-fg-secondary">Features near point: {nldi?.feature_count ?? 0}</div>
            )}
          </div>
          <div className="rounded-ds border border-border bg-canvas-subtle p-3">
            <div className="mb-1 font-semibold text-fg">US EPA portals</div>
            <p className="mb-2 text-fg-secondary">{epa?.note}</p>
            <div className="flex flex-wrap gap-2">
              {(epa?.links || []).map((l) => (
                <a
                  key={l.url}
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-ds border border-border bg-surface px-2 py-1 text-[11px] text-accent hover:bg-canvas-subtle"
                >
                  {l.title}
                </a>
              ))}
            </div>
          </div>
          <p className="text-[10px] text-fg-tertiary">API time: {data.fetched_at}</p>
        </div>
      )}
      <div className="mt-3 flex items-center gap-2 text-[10px] text-fg-tertiary">
        <GlowDot color={THEME.success} size={5} pulse={!!data && !err} />
        <span>
          Polls every {Math.min(Math.max(pollMinutes, 5), 15)} min while this panel is mounted. Cached if the network fails.
        </span>
      </div>
    </div>
  );
}
