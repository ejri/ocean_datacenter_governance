#!/usr/bin/env node
/**
 * Sample Open-Meteo Forecast API call for Victoria, BC (same query shape as src/api/fetchGeodataBundle.js).
 * Run: node scripts/open-meteo-forecast-sample.mjs
 */

const BASE = "https://api.open-meteo.com/v1/forecast";
/** Victoria, British Columbia */
const LAT = 48.4284;
const LNG = -123.3656;

async function main() {
  const u = new URL(BASE);
  u.searchParams.set("latitude", String(LAT));
  u.searchParams.set("longitude", String(LNG));
  u.searchParams.set("current", "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_direction_10m,cloud_cover");
  u.searchParams.set("hourly", "temperature_2m,precipitation,rain,showers,cloud_cover,wind_speed_10m");
  u.searchParams.set("wind_speed_unit", "ms");
  u.searchParams.set("timezone", "auto");
  u.searchParams.set("past_days", "1");
  u.searchParams.set("forecast_days", "2");

  const res = await fetch(u.toString());
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
  const data = JSON.parse(text);
  if (data.error) throw new Error(data.reason || data.error);

  const c = data.current;
  console.log("Open-Meteo forecast — Victoria, BC");
  console.log("URL:", u.toString());
  console.log("\nCurrent:");
  console.log(`  temperature_2m:        ${c?.temperature_2m}`);
  console.log(`  relative_humidity_2m:  ${c?.relative_humidity_2m}`);
  console.log(`  precipitation:         ${c?.precipitation}`);
  console.log(`  wind_speed_10m (m/s):  ${c?.wind_speed_10m}`);
  console.log(`  wind_direction_10m:    ${c?.wind_direction_10m}`);
  console.log(`  cloud_cover:           ${c?.cloud_cover}`);
  console.log(`  timezone:              ${data.timezone}`);

  const hi = data.hourly;
  const n = Math.min(8, hi?.time?.length ?? 0);
  console.log("\nNext hourly rows (preview):");
  for (let i = 0; i < n; i++) {
    console.log(
      `  ${hi.time[i]} | T=${hi.temperature_2m?.[i]}°C precip=${hi.precipitation?.[i]} rain=${hi.rain?.[i]} showers=${hi.showers?.[i]} cloud=${hi.cloud_cover?.[i]} wind=${hi.wind_speed_10m?.[i]} m/s`
    );
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
