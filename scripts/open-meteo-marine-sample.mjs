#!/usr/bin/env node
/**
 * Sample Open-Meteo Marine Weather Forecast API call — Gulf of Georgia / Juan de Fuca Strait area
 * (same query shape as src/api/fetchGeodataBundle.js openMeteoMarine).
 *
 * Run: node scripts/open-meteo-marine-sample.mjs
 */

const MARINE = "https://marine-api.open-meteo.com/v1/marine";
/** Near Victoria coastline — adjust for open-ocean vs coastal */
const LAT = 48.38;
const LNG = -123.4;

async function main() {
  const u = new URL(MARINE);
  u.searchParams.set("latitude", String(LAT));
  u.searchParams.set("longitude", String(LNG));
  u.searchParams.set(
    "current",
    "wave_height,wave_direction,wave_period,wind_wave_height,swell_wave_height,ocean_current_velocity,sea_surface_temperature"
  );
  u.searchParams.set("hourly", "wave_height,swell_wave_height,sea_surface_temperature");
  u.searchParams.set("timezone", "auto");
  u.searchParams.set("forecast_days", "7");

  const res = await fetch(u.toString());
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
  const data = JSON.parse(text);
  if (data.error) throw new Error(data.reason || data.error);

  const c = data.current;
  console.log("Open-Meteo Marine — Juan de Fuca / Strait of Georgia area");
  console.log("URL:", u.toString());
  console.log("\nCurrent marine:");
  console.log(`  wave_height (m):           ${c?.wave_height}`);
  console.log(`  wave_direction (°):        ${c?.wave_direction}`);
  console.log(`  wave_period (s):           ${c?.wave_period}`);
  console.log(`  wind_wave_height (m):      ${c?.wind_wave_height}`);
  console.log(`  swell_wave_height (m):     ${c?.swell_wave_height}`);
  console.log(`  ocean_current_velocity:    ${c?.ocean_current_velocity} ${data.current_units?.ocean_current_velocity ?? ""}`);
  console.log(`  sea_surface_temperature:   ${c?.sea_surface_temperature} °C`);
  console.log(`  timezone:                  ${data.timezone}`);

  const hi = data.hourly;
  const n = Math.min(8, hi?.time?.length ?? 0);
  console.log("\nHourly preview (time | wave m | swell m | SST °C):");
  for (let i = 0; i < n; i++) {
    console.log(
      `  ${hi.time[i]} | wave=${hi.wave_height?.[i]} | swell=${hi.swell_wave_height?.[i]} | SST=${hi.sea_surface_temperature?.[i]}`
    );
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
