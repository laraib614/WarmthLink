import asyncio
import time
from typing import Any

import httpx
from fastapi import HTTPException, status

from app.core.config import Settings, get_settings
from app.models.schemas import GeocodeResponse, round_approx_coord


class GeocodeService:
    """
    Server-side OpenStreetMap Nominatim proxy with:
    - Custom User-Agent header (WarmthLink/1.0)
    - Max 1 request/second rate throttle
    - In-memory query cache
    - Coordinate rounding (~500m-1km) for privacy
    """

    def __init__(self, settings: Settings | None = None):
        self.settings = settings or get_settings()
        self._cache: dict[str, GeocodeResponse] = {}
        self._lock = asyncio.Lock()
        self._last_request_ts: float = 0.0

    async def geocode(self, query: str) -> GeocodeResponse:
        normalized = " ".join(query.strip().lower().split())
        if normalized in self._cache:
            return self._cache[normalized]

        async with self._lock:
            if normalized in self._cache:
                return self._cache[normalized]

            elapsed = time.monotonic() - self._last_request_ts
            if elapsed < 1.0:
                await asyncio.sleep(1.0 - elapsed)

            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(
                    f"{self.settings.nominatim_base_url}/search",
                    params={"q": query, "format": "json", "limit": 1},
                    headers={"User-Agent": self.settings.nominatim_user_agent},
                )
                self._last_request_ts = time.monotonic()

            if resp.status_code != 200:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Geocoding provider error",
                )

            results: list[dict[str, Any]] = resp.json()
            if not results:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Location not found",
                )

            top = results[0]
            result = GeocodeResponse(
                approxLat=round_approx_coord(float(top["lat"])),
                approxLng=round_approx_coord(float(top["lon"])),
                displayName=str(top.get("display_name", query)),
            )
            self._cache[normalized] = result
            return result
