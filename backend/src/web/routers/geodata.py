"""Aggregate real-time public geospatial and environmental APIs for map sites.

Fetches: Open-Meteo (marine + forecast), Canada Open Government CKAN (DFO),
USGS NLDI (hydrography-linked features), optional OpenWeatherMap.

EPA: authoritative portal links (Data, WATERS Geo OpenAPI, geospatial downloads);
live CKAN catalog endpoints for EPA have moved — clients should follow those links.
"""

from __future__ import annotations

import asyncio
import json
import os
from datetime import datetime, timezone
from typing import Any

import httpx
import structlog
from fastapi import APIRouter, Query
from pydantic import BaseModel, Field

log = structlog.get_logger()
router = APIRouter(prefix="/geodata", tags=["geodata"])

OPEN_METEO_MARINE = "https://marine-api.open-meteo.com/v1/marine"
OPEN_METEO_FORECAST = "https://api.open-meteo.com/v1/forecast"
CANADA_CKAN = "https://open.canada.ca/data/api/3/action/package_search"
USGS_NLDI = "https://api.water.usgs.gov/nldi/positions"
OPENWEATHER = "https://api.openweathermap.org/data/2.5/weather"


class GeodataSiteResponse(BaseModel):
    coordinates: dict[str, float]
    fetched_at: str = Field(description="UTC ISO8601 timestamp")
    open_meteo_marine: dict[str, Any] | None = None
    open_meteo_forecast: dict[str, Any] | None = None
    open_weather: dict[str, Any] | None = None
    canada_open_dfo: dict[str, Any] | None = None
    usgs_nldi: dict[str, Any] | None = None
    epa_datagov: dict[str, Any] | None = None
    references: list[dict[str, str]] = Field(default_factory=list)


def _err(msg: str) -> dict[str, str]:
    return {"error": msg}


async def _get_json(client: httpx.AsyncClient, url: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
    resp = await client.get(url, params=params, timeout=25.0)
    resp.raise_for_status()
    return resp.json()


async def _open_meteo_marine(client: httpx.AsyncClient, lat: float, lng: float) -> dict[str, Any]:
    try:
        data = await _get_json(
            client,
            OPEN_METEO_MARINE,
            {
                "latitude": lat,
                "longitude": lng,
                "current": "sea_surface_temperature,wave_height,wave_direction",
            },
        )
        return {"source": OPEN_METEO_MARINE, "current": data.get("current"), "timezone": data.get("timezone")}
    except Exception as exc:  # noqa: BLE001
        log.warning("open_meteo_marine_failed", error=str(exc))
        return _err(str(exc))


async def _open_meteo_forecast(client: httpx.AsyncClient, lat: float, lng: float) -> dict[str, Any]:
    try:
        data = await _get_json(
            client,
            OPEN_METEO_FORECAST,
            {
                "latitude": lat,
                "longitude": lng,
                "current": "temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m",
            },
        )
        return {"source": OPEN_METEO_FORECAST, "current": data.get("current"), "timezone": data.get("timezone")}
    except Exception as exc:  # noqa: BLE001
        log.warning("open_meteo_forecast_failed", error=str(exc))
        return _err(str(exc))


async def _openweather(client: httpx.AsyncClient, lat: float, lng: float) -> dict[str, Any] | None:
    key = (os.environ.get("OPENWEATHER_API_KEY") or "").strip()
    if not key:
        return None
    try:
        data = await _get_json(
            client,
            OPENWEATHER,
            {"lat": lat, "lon": lng, "appid": key, "units": "metric"},
        )
        return {
            "source": OPENWEATHER,
            "name": data.get("name"),
            "main": data.get("main"),
            "weather": data.get("weather"),
            "wind": data.get("wind"),
        }
    except Exception as exc:  # noqa: BLE001
        log.warning("openweather_failed", error=str(exc))
        return _err(str(exc))


async def _canada_dfo(client: httpx.AsyncClient) -> dict[str, Any]:
    try:
        data = await _get_json(
            client,
            CANADA_CKAN,
            {"fq": "organization:dfo-mpo", "rows": 8},
        )
        res = data.get("result", {})
        rows = res.get("results", [])
        def _title(t: Any) -> str:
            if isinstance(t, dict):
                return (t.get("en") or t.get("fr") or next(iter(t.values()), "") or "").strip() or "Untitled"
            return str(t or "Untitled")

        slim = [
            {
                "title": _title(r.get("title")),
                "name": r.get("name"),
                "url": f"https://open.canada.ca/data/en/dataset/{r.get('name')}"
                if r.get("name")
                else "",
            }
            for r in rows
        ]
        return {"source": "https://search.open.canada.ca/opendata/", "count": res.get("count"), "packages": slim}
    except Exception as exc:  # noqa: BLE001
        log.warning("canada_ckan_failed", error=str(exc))
        return _err(str(exc))


async def _epa_portals() -> dict[str, Any]:
    """EPA dataset search APIs move between portals; return authoritative entry points."""
    return {
        "source": "https://www.epa.gov/data",
        "note": "Use EPA Data, WATERS Geo OpenAPI, and EPA waterdata geospatial downloads for live GIS and water program layers.",
        "packages": [],
        "links": [
            {"title": "US EPA — Data", "url": "https://www.epa.gov/data"},
            {"title": "WATERS Geo — OpenAPI", "url": "https://watersgeo.epa.gov/openapi/waters/"},
            {"title": "WATERS geospatial downloads", "url": "https://www.epa.gov/waterdata/waters-geospatial-data-downloads"},
        ],
    }


async def _usgs_nldi(client: httpx.AsyncClient, lat: float, lng: float) -> dict[str, Any]:
    try:
        coords = f"POINT({lng} {lat})"
        data = await _get_json(client, USGS_NLDI, {"coords": coords, "f": "json"})
        feats = data.get("features") or []
        sample_raw = feats[:3]
        try:
            sample = json.loads(json.dumps(sample_raw, default=str))
        except (TypeError, ValueError):
            sample = []
        return {
            "source": "https://www.usgs.gov/national-hydrography",
            "feature_count": len(feats),
            "sample": sample,
        }
    except Exception as exc:  # noqa: BLE001
        log.warning("usgs_nldi_failed", error=str(exc))
        return _err(str(exc))


def _geodata_references() -> list[dict[str, str]]:
    return [
        {"name": "Open Government (Canada) — DFO", "url": "https://search.open.canada.ca/opendata/?owner_org=dfo-mpo"},
        {"name": "US EPA — Data", "url": "https://www.epa.gov/data"},
        {"name": "EPA WATERS Geo (OpenAPI)", "url": "https://watersgeo.epa.gov/openapi/waters/"},
        {"name": "USGS — National Hydrography", "url": "https://www.usgs.gov/national-hydrography"},
        {"name": "USGS — Watershed Boundary Dataset", "url": "https://www.usgs.gov/national-hydrography/watershed-boundary-dataset"},
        {"name": "USGS — 3D Elevation Program", "url": "https://www.usgs.gov/3d-elevation-program"},
        {"name": "Open-Meteo", "url": "https://open-meteo.com/"},
        {"name": "OpenWeatherMap API", "url": "https://openweathermap.org/api"},
    ]


@router.get("/site", response_model=GeodataSiteResponse)
async def geodata_for_site(
    lat: float = Query(..., ge=-90, le=90, description="Latitude (WGS84)"),
    lng: float = Query(..., ge=-180, le=180, description="Longitude (WGS84)"),
) -> GeodataSiteResponse:
    refs = _geodata_references()
    try:
        async with httpx.AsyncClient(
            headers={"User-Agent": "Mozilla/5.0 (compatible; OceanDCGovernance/1.0; +https://github.com/ejri/ocean_datacenter_governance)"}
        ) as client:
            marine, forecast, canada, epa, nldi, owm = await asyncio.gather(
                _open_meteo_marine(client, lat, lng),
                _open_meteo_forecast(client, lat, lng),
                _canada_dfo(client),
                _epa_portals(),
                _usgs_nldi(client, lat, lng),
                _openweather(client, lat, lng),
            )

        return GeodataSiteResponse(
            coordinates={"lat": lat, "lng": lng},
            fetched_at=datetime.now(timezone.utc).isoformat(),
            open_meteo_marine=marine,
            open_meteo_forecast=forecast,
            open_weather=owm,
            canada_open_dfo=canada,
            usgs_nldi=nldi,
            epa_datagov=epa,
            references=refs,
        )
    except Exception as exc:  # noqa: BLE001
        log.exception("geodata_site_failed", lat=lat, lng=lng, error=str(exc))
        epa = await _epa_portals()
        fallback = _err("aggregate fetch failed; see server logs")
        return GeodataSiteResponse(
            coordinates={"lat": lat, "lng": lng},
            fetched_at=datetime.now(timezone.utc).isoformat(),
            open_meteo_marine=fallback,
            open_meteo_forecast=fallback,
            open_weather=None,
            canada_open_dfo=fallback,
            usgs_nldi=fallback,
            epa_datagov=epa,
            references=refs,
        )
