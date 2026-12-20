from copy import deepcopy
from datetime import datetime, timezone
from typing import Any


def _seed_requests() -> dict[str, dict[str, Any]]:
    records = [
        {
            "id": "req-001",
            "requesterId": "dev-requester-001",
            "title": "Warm blankets and winter coats for family of four",
            "description": (
                "Recently relocated family needs insulated blankets and adult/child "
                "winter jackets before temperatures drop this weekend."
            ),
            "category": "winter_clothing",
            "items": ["2 adult coats", "2 child coats", "4 thermal blankets"],
            "status": "verified",
            "urgencyAdvisory": "high",
            "advisory": True,
            "neighborhood": "Northside Community District",
            "approxLat": 40.76,
            "approxLng": -73.99,
            "exactAddress": "214 Maplewood Ave, Apt 3B, Northside",
            "contactNotes": "Ring buzzer 3B after 4 PM.",
            "createdAt": "2026-12-17T10:30:00Z",
            "updatedAt": "2026-12-17T10:30:00Z",
        },
        {
            "id": "req-002",
            "requesterId": "dev-requester-002",
            "title": "Weekly pantry essentials and infant formula",
            "description": (
                "Elderly caregiver looking after twin infants needs non-perishable "
                "groceries and stage-1 formula."
            ),
            "category": "food",
            "items": ["Infant formula", "Rice & lentils", "Canned vegetables"],
            "status": "pending",
            "urgencyAdvisory": "medium",
            "advisory": True,
            "neighborhood": "Riverview East",
            "approxLat": 40.74,
            "approxLng": -73.97,
            "exactAddress": "88 Riverview Terrace, Ground Floor",
            "contactNotes": "Side entrance near the community garden.",
            "createdAt": "2026-12-17T14:15:00Z",
            "updatedAt": "2026-12-17T14:15:00Z",
        },
        {
            "id": "req-003",
            "requesterId": "dev-requester-003",
            "assignedVolunteerId": "dev-volunteer-001",
            "title": "Portable space heater & thermal socks",
            "description": (
                "Heating unit is under repair; temporary safe electric space heater "
                "and warm socks needed for senior resident."
            ),
            "category": "heating",
            "items": ["1 tip-over safe heater", "Thermal wool socks"],
            "status": "assigned",
            "urgencyAdvisory": "high",
            "advisory": True,
            "neighborhood": "Oakwood Heights",
            "approxLat": 40.77,
            "approxLng": -73.96,
            "exactAddress": "409 Oakwood Crest, Unit 12",
            "contactNotes": "Call volunteer coordinator upon arrival at lobby.",
            "createdAt": "2026-12-16T18:00:00Z",
            "updatedAt": "2026-12-16T18:00:00Z",
        },
        {
            "id": "req-004",
            "requesterId": "dev-requester-004",
            "assignedVolunteerId": "dev-volunteer-001",
            "title": "First-aid supplies and thermometer",
            "description": (
                "Community volunteer hub restocking basic over-the-counter first-aid "
                "kits for local outreach."
            ),
            "category": "medical",
            "items": ["Digital thermometer", "Bandages", "Antiseptic wipes"],
            "status": "delivered",
            "urgencyAdvisory": "low",
            "advisory": True,
            "neighborhood": "Midtown West",
            "approxLat": 40.75,
            "approxLng": -73.99,
            "exactAddress": "55 West 42nd St, Community Room B",
            "contactNotes": "Front desk accepts outreach boxes.",
            "createdAt": "2026-12-15T09:00:00Z",
            "updatedAt": "2026-12-15T09:00:00Z",
        },
    ]
    return {item["id"]: item for item in records}


class InMemoryRepository:
    """
    Zero-AWS local development repository matching DynamoRepository's interface.
    Enabled strictly when ENV=local AND USE_IN_MEMORY_DB=true.
    """

    def __init__(self, seed: bool = True):
        self._requests: dict[str, dict[str, Any]] = _seed_requests() if seed else {}
        self._pledges: dict[str, dict[str, Any]] = {}
        self._rate_limits: dict[str, int] = {}
        self._role_requests: dict[str, dict[str, Any]] = {}

    def list_requests(
        self,
        category: str | None = None,
        status: str | None = None,
        urgency: str | None = None,
        search: str | None = None,
    ) -> list[dict[str, Any]]:
        items = sorted(
            self._requests.values(),
            key=lambda x: x.get("createdAt", ""),
            reverse=True,
        )
        if category and category != "all":
            items = [i for i in items if i.get("category") == category]
        if status and status != "all":
            items = [i for i in items if i.get("status") == status]
        if urgency and urgency != "all":
            items = [i for i in items if i.get("urgencyAdvisory") == urgency]
        if search:
            q = search.strip().lower()
            items = [
                i
                for i in items
                if q in i.get("title", "").lower()
                or q in i.get("description", "").lower()
                or q in i.get("neighborhood", "").lower()
                or any(q in str(it).lower() for it in i.get("items", []))
            ]
        return [deepcopy(i) for i in items]

    def get_request(self, request_id: str) -> dict[str, Any] | None:
        item = self._requests.get(request_id)
        return deepcopy(item) if item else None

    def create_request(self, item: dict[str, Any]) -> dict[str, Any]:
        stored = deepcopy(item)
        self._requests[stored["id"]] = stored
        return deepcopy(stored)

    def update_request_status(
        self,
        request_id: str,
        new_status: str,
        assigned_volunteer_id: str | None = None,
    ) -> dict[str, Any] | None:
        item = self._requests.get(request_id)
        if not item:
            return None
        item["status"] = new_status
        item["updatedAt"] = datetime.now(timezone.utc).isoformat()
        if assigned_volunteer_id is not None:
            item["assignedVolunteerId"] = assigned_volunteer_id
        return deepcopy(item)

    def create_pledge(self, item: dict[str, Any]) -> dict[str, Any]:
        stored = deepcopy(item)
        self._pledges[stored["id"]] = stored
        return deepcopy(stored)

    def get_stats(self) -> dict[str, Any]:
        cat_counts: dict[str, int] = {}
        status_counts: dict[str, int] = {}
        for item in self._requests.values():
            cat = item.get("category", "other")
            st = item.get("status", "pending")
            cat_counts[cat] = cat_counts.get(cat, 0) + 1
            status_counts[st] = status_counts.get(st, 0) + 1

        return {
            "byCategory": [{"category": k, "count": v} for k, v in sorted(cat_counts.items())],
            "byStatus": [{"status": k, "count": v} for k, v in sorted(status_counts.items())],
            "totalRequests": len(self._requests),
        }

    def check_and_increment_rate_limit(self, user_sub: str, daily_limit: int) -> bool:
        day_key = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        pk = f"ai:{user_sub}:{day_key}"
        current = self._rate_limits.get(pk, 0)
        if current >= daily_limit:
            return False
        self._rate_limits[pk] = current + 1
        return True

    def upsert_role_request(self, record: dict[str, Any]) -> dict[str, Any]:
        stored = deepcopy(record)
        self._role_requests[stored["userSub"]] = stored
        return deepcopy(stored)

    def get_role_request(self, user_sub: str) -> dict[str, Any] | None:
        item = self._role_requests.get(user_sub)
        return deepcopy(item) if item else None

    def list_role_requests(self) -> list[dict[str, Any]]:
        pending = sorted(
            [i for i in self._role_requests.values() if i.get("status") == "pending"],
            key=lambda x: x.get("createdAt", ""),
            reverse=True,
        )
        reviewed = sorted(
            [i for i in self._role_requests.values() if i.get("status") != "pending"],
            key=lambda x: x.get("reviewedAt") or x.get("createdAt", ""),
            reverse=True,
        )
        return [deepcopy(i) for i in (pending + reviewed)]

    def review_role_request(
        self,
        user_sub: str,
        decision: str,
        reviewed_by: str,
    ) -> dict[str, Any] | None:
        item = self._role_requests.get(user_sub)
        if not item:
            return None
        item["status"] = decision
        item["reviewedAt"] = datetime.now(timezone.utc).isoformat()
        item["reviewedBy"] = reviewed_by
        return deepcopy(item)
