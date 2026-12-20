import copy
import json
import logging
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.core.logging import PIIScrubbingJSONFormatter
from app.dependencies import get_ai_service, get_dynamo_repo, get_geocode_service, get_s3_service
from app.main import app
from app.services.ai_service import AIService
from app.services.geocode_service import GeocodeService
from app.services.s3_service import S3Service


class InMemoryDynamoRepo:
    """In-memory mock of DynamoRepository for fast, isolated pytest runs."""

    def __init__(self):
        self.requests: dict[str, dict[str, Any]] = {}
        self.pledges: dict[str, dict[str, Any]] = {}
        self.rate_counts: dict[str, int] = {}

    def list_requests(
        self,
        category: str | None = None,
        status: str | None = None,
        urgency: str | None = None,
        search: str | None = None,
    ) -> list[dict[str, Any]]:
        items = list(self.requests.values())
        if category and category != "all":
            items = [i for i in items if i["category"] == category]
        if status and status != "all":
            items = [i for i in items if i["status"] == status]
        if urgency and urgency != "all":
            items = [i for i in items if i["urgencyAdvisory"] == urgency]
        if search:
            q = search.lower()
            items = [
                i
                for i in items
                if q in i["title"].lower()
                or q in i["description"].lower()
                or q in i["neighborhood"].lower()
            ]
        return sorted(items, key=lambda x: x["createdAt"], reverse=True)

    def get_request(self, request_id: str) -> dict[str, Any] | None:
        item = self.requests.get(request_id)
        return copy.deepcopy(item) if item else None

    def create_request(self, item: dict[str, Any]) -> dict[str, Any]:
        self.requests[item["id"]] = copy.deepcopy(item)
        return copy.deepcopy(item)

    def update_request_status(
        self,
        request_id: str,
        new_status: str,
        assigned_volunteer_id: str | None = None,
    ) -> dict[str, Any] | None:
        item = self.requests.get(request_id)
        if not item:
            return None
        item["status"] = new_status
        if assigned_volunteer_id is not None:
            item["assignedVolunteerId"] = assigned_volunteer_id
        return copy.deepcopy(item)

    def create_pledge(self, item: dict[str, Any]) -> dict[str, Any]:
        self.pledges[item["id"]] = copy.deepcopy(item)
        return copy.deepcopy(item)

    def get_stats(self) -> dict[str, Any]:
        cat_counts: dict[str, int] = {}
        status_counts: dict[str, int] = {}
        for item in self.requests.values():
            cat_counts[item["category"]] = cat_counts.get(item["category"], 0) + 1
            status_counts[item["status"]] = status_counts.get(item["status"], 0) + 1
        return {
            "byCategory": [{"category": k, "count": v} for k, v in sorted(cat_counts.items())],
            "byStatus": [{"status": k, "count": v} for k, v in sorted(status_counts.items())],
            "totalRequests": len(self.requests),
        }

    def check_and_increment_rate_limit(self, user_sub: str, daily_limit: int) -> bool:
        count = self.rate_counts.get(user_sub, 0)
        if count >= daily_limit:
            return False
        self.rate_counts[user_sub] = count + 1
        return True


class FakeS3Client:
    def generate_presigned_url(self, ClientMethod: str, Params: dict[str, Any], ExpiresIn: int) -> str:
        return f"https://s3.example.com/{Params['Bucket']}/{Params['Key']}?expires={ExpiresIn}"


@pytest.fixture
def mock_repo() -> InMemoryDynamoRepo:
    return InMemoryDynamoRepo()


@pytest.fixture
def client(mock_repo: InMemoryDynamoRepo):
    local_settings = Settings(env="local", ai_daily_rate_limit=2)
    s3_svc = S3Service(settings=local_settings, client=FakeS3Client())
    ai_svc = AIService(settings=local_settings)
    geo_svc = GeocodeService(settings=local_settings)

    app.dependency_overrides[get_settings] = lambda: local_settings
    app.dependency_overrides[get_dynamo_repo] = lambda: mock_repo
    app.dependency_overrides[get_s3_service] = lambda: s3_svc
    app.dependency_overrides[get_ai_service] = lambda: ai_svc
    app.dependency_overrides[get_geocode_service] = lambda: geo_svc

    with TestClient(app) as tc:
        yield tc

    app.dependency_overrides.clear()


def test_health_check(client: TestClient):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_create_request_rbac_and_location_privacy(client: TestClient):
    payload = {
        "title": "Need winter coats",
        "category": "winter_clothing",
        "description": "Two adult coats needed in North York",
        "items": ["winter coat"],
        "neighborhood": "North York",
        "approxLat": 43.761539,
        "approxLng": -79.411079,
        "exactAddress": "123 Secret Street, Apt 5",
        "contactNotes": "Phone 416-555-0199",
    }

    # Unauthenticated -> 401
    assert client.post("/api/requests", json=payload).status_code == 401

    # Donor cannot create aid requests -> 403
    resp_donor = client.post(
        "/api/requests",
        json=payload,
        headers={"X-Dev-User-Id": "donor-1", "X-Dev-User-Groups": "donor"},
    )
    assert resp_donor.status_code == 403

    # Requester can create -> 201, coordinates rounded
    resp_req = client.post(
        "/api/requests",
        json=payload,
        headers={"X-Dev-User-Id": "req-1", "X-Dev-User-Groups": "requester"},
    )
    assert resp_req.status_code == 201
    created = resp_req.json()
    assert created["approxLat"] == 43.76
    assert created["approxLng"] == -79.41
    assert created["deliveryDetails"]["exactAddress"] == "123 Secret Street, Apt 5"

    req_id = created["id"]

    # Public list NEVER includes exactAddress or contactNotes
    list_resp = client.get("/api/requests")
    assert list_resp.status_code == 200
    items = list_resp.json()["items"]
    assert len(items) == 1
    assert "deliveryDetails" not in items[0]
    assert "exactAddress" not in items[0]

    # Public detail redacts deliveryDetails
    anon_detail = client.get(f"/api/requests/{req_id}")
    assert anon_detail.status_code == 200
    assert anon_detail.json()["deliveryDetails"] is None

    # Unassigned volunteer cannot see deliveryDetails
    vol_detail = client.get(
        f"/api/requests/{req_id}",
        headers={"X-Dev-User-Id": "vol-1", "X-Dev-User-Groups": "volunteer"},
    )
    assert vol_detail.status_code == 200
    assert vol_detail.json()["deliveryDetails"] is None

    # Admin assigns vol-1 -> now vol-1 CAN see deliveryDetails
    assign_resp = client.patch(
        f"/api/requests/{req_id}/status",
        json={"status": "assigned", "assignedVolunteerId": "vol-1"},
        headers={"X-Dev-User-Id": "admin-1", "X-Dev-User-Groups": "admin"},
    )
    assert assign_resp.status_code == 200
    assert assign_resp.json()["assignedVolunteerId"] == "vol-1"

    assigned_vol_detail = client.get(
        f"/api/requests/{req_id}",
        headers={"X-Dev-User-Id": "vol-1", "X-Dev-User-Groups": "volunteer"},
    )
    assert assigned_vol_detail.status_code == 200
    assert assigned_vol_detail.json()["deliveryDetails"]["exactAddress"] == "123 Secret Street, Apt 5"


def test_status_update_rbac_and_pledge_rbac(client: TestClient, mock_repo: InMemoryDynamoRepo):
    mock_repo.create_request(
        {
            "id": "req-100",
            "requesterId": "req-owner",
            "title": "Blankets needed",
            "category": "winter_clothing",
            "description": "Need 2 blankets",
            "items": ["blanket"],
            "status": "verified",
            "urgencyAdvisory": "medium",
            "advisory": True,
            "neighborhood": "Downtown",
            "approxLat": 43.65,
            "approxLng": -79.38,
            "assignedVolunteerId": "vol-assigned",
            "createdAt": "2026-12-19T10:00:00Z",
        }
    )

    # Unassigned volunteer cannot update status -> 403
    r1 = client.patch(
        "/api/requests/req-100/status",
        json={"status": "delivered"},
        headers={"X-Dev-User-Id": "vol-other", "X-Dev-User-Groups": "volunteer"},
    )
    assert r1.status_code == 403

    # Assigned volunteer can update status -> 200
    r2 = client.patch(
        "/api/requests/req-100/status",
        json={"status": "delivered"},
        headers={"X-Dev-User-Id": "vol-assigned", "X-Dev-User-Groups": "volunteer"},
    )
    assert r2.status_code == 200
    assert r2.json()["status"] == "delivered"

    # Requester cannot pledge -> 403
    p1 = client.post(
        "/api/requests/req-100/pledge",
        json={"message": "Can drop off", "offeredItems": ["blanket"], "estimatedDropoffWindow": "Tonight"},
        headers={"X-Dev-User-Id": "req-owner", "X-Dev-User-Groups": "requester"},
    )
    assert p1.status_code == 403

    # Donor can pledge -> 201
    p2 = client.post(
        "/api/requests/req-100/pledge",
        json={"message": "Can drop off", "offeredItems": ["blanket"], "estimatedDropoffWindow": "Tonight"},
        headers={"X-Dev-User-Id": "donor-1", "X-Dev-User-Groups": "donor"},
    )
    assert p2.status_code == 201
    assert p2.json()["donorId"] == "donor-1"

    # Stats endpoint reflects real repo counts
    stats = client.get("/api/stats").json()
    assert stats["totalRequests"] == 1
    assert stats["byCategory"] == [{"category": "winter_clothing", "count": 1}]
    assert stats["byStatus"] == [{"status": "delivered", "count": 1}]


def test_prod_mode_rejects_dev_headers(mock_repo: InMemoryDynamoRepo):
    prod_settings = Settings(env="prod")
    app.dependency_overrides[get_settings] = lambda: prod_settings
    app.dependency_overrides[get_dynamo_repo] = lambda: mock_repo
    try:
        with TestClient(app) as tc:
            resp = tc.post(
                "/api/uploads/presign",
                json={"filename": "a.jpg", "contentType": "image/jpeg", "sizeBytes": 1000},
                headers={"X-Dev-User-Id": "attacker", "X-Dev-User-Groups": "admin"},
            )
            assert resp.status_code == 401
    finally:
        app.dependency_overrides.clear()


def test_presign_validation(client: TestClient):
    headers = {"X-Dev-User-Id": "user-1", "X-Dev-User-Groups": "requester"}

    ok = client.post(
        "/api/uploads/presign",
        json={"filename": "winter coat.jpg", "contentType": "image/jpeg", "sizeBytes": 1024},
        headers=headers,
    )
    assert ok.status_code == 200
    data = ok.json()
    assert data["expiresIn"] == 60
    assert data["fileKey"].startswith("uploads/user-1/")

    bad_mime = client.post(
        "/api/uploads/presign",
        json={"filename": "virus.exe", "contentType": "application/x-msdownload", "sizeBytes": 1024},
        headers=headers,
    )
    assert bad_mime.status_code == 400


def test_ai_parse_fallback_translate_and_rate_limit(client: TestClient):
    headers = {"X-Dev-User-Id": "ai-user", "X-Dev-User-Groups": "requester"}

    r1 = client.post(
        "/api/ai/parse",
        json={"text": "Urgent: need 2 winter coats and a blanket for elderly parent"},
        headers=headers,
    )
    assert r1.status_code == 200
    body = r1.json()
    assert body["advisory"] is True
    assert body["category"] == "winter_clothing"
    assert body["urgencyAdvisory"] == "high"

    r2 = client.post(
        "/api/ai/translate",
        json={"text": "Need warm blankets", "targetLanguage": "fr"},
        headers=headers,
    )
    assert r2.status_code == 200
    assert r2.json()["advisory"] is True

    # 3rd request exceeds local test limit of 2 -> 429
    r3 = client.post(
        "/api/ai/parse",
        json={"text": "Need food and water"},
        headers=headers,
    )
    assert r3.status_code == 429


def test_geocode_proxy_and_cache(client: TestClient, monkeypatch: pytest.MonkeyPatch):
    calls = {"count": 0}

    class FakeResp:
        status_code = 200

        def json(self):
            return [{"lat": "43.761539", "lon": "-79.411079", "display_name": "North York, Toronto, ON"}]

    async def fake_get(self, url, params=None, headers=None):
        calls["count"] += 1
        assert headers["User-Agent"].startswith("WarmthLink/1.0")
        return FakeResp()

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)

    auth_headers = {"X-Dev-User-Id": "geo-user", "X-Dev-User-Groups": "requester"}
    r1 = client.post("/api/geocode", json={"query": "North York, Toronto"}, headers=auth_headers)
    assert r1.status_code == 200
    assert r1.json()["approxLat"] == 43.76
    assert r1.json()["approxLng"] == -79.41

    # Second identical query should hit cache (no extra Nominatim call)
    r2 = client.post("/api/geocode", json={"query": "  north york, toronto  "}, headers=auth_headers)
    assert r2.status_code == 200
    assert calls["count"] == 1


def test_pii_scrubbing_log_formatter():
    formatter = PIIScrubbingJSONFormatter()
    record = logging.LogRecord(
        name="test",
        level=logging.INFO,
        pathname=__file__,
        lineno=1,
        msg="User user@example.com called from 416-555-0199 with Bearer abc.def.ghi",
        args=(),
        exc_info=None,
    )
    record.extra_data = {"exactAddress": "123 Private Ln", "requestId": "req-1"}
    formatted = json.loads(formatter.format(record))
    assert "user@example.com" not in formatted["message"]
    assert "416-555-0199" not in formatted["message"]
    assert "abc.def.ghi" not in formatted["message"]
    assert formatted["data"]["exactAddress"] == "[REDACTED]"
    assert formatted["data"]["requestId"] == "req-1"


def test_authorized_detail_endpoint_and_in_memory_repo():
    from app.db.memory import InMemoryRepository
    from app.dependencies import get_dynamo_repo
    from app.main import app

    repo = InMemoryRepository(seed=True)
    app.dependency_overrides[get_dynamo_repo] = lambda: repo
    try:
        local_client = TestClient(app)

        # Unauthenticated call must return 401
        r_unauth = local_client.get("/api/requests/req-003/authorized")
        assert r_unauth.status_code == 401

        # Donor receives redacted response (no deliveryDetails)
        r_donor = local_client.get(
            "/api/requests/req-003/authorized",
            headers={"X-Dev-User-Id": "dev-donor-001", "X-Dev-User-Groups": "donor"},
        )
        assert r_donor.status_code == 200
        assert r_donor.json()["deliveryDetails"] is None

        # Assigned volunteer receives exact deliveryDetails
        r_vol = local_client.get(
            "/api/requests/req-003/authorized",
            headers={"X-Dev-User-Id": "dev-volunteer-001", "X-Dev-User-Groups": "volunteer"},
        )
        assert r_vol.status_code == 200
        assert "Oakwood Crest" in r_vol.json()["deliveryDetails"]["exactAddress"]

        # Admin receives exact deliveryDetails
        r_admin = local_client.get(
            "/api/requests/req-003/authorized",
            headers={"X-Dev-User-Id": "dev-admin-001", "X-Dev-User-Groups": "admin"},
        )
        assert r_admin.status_code == 200
        assert "Oakwood Crest" in r_admin.json()["deliveryDetails"]["exactAddress"]

        # Stats match seeded records
        stats = repo.get_stats()
        assert stats["totalRequests"] == 4
        assert sum(entry["count"] for entry in stats["byStatus"]) == 4

        # Rate limit enforces cap
        assert repo.check_and_increment_rate_limit("u-test", 1) is True
        assert repo.check_and_increment_rate_limit("u-test", 1) is False
    finally:
        app.dependency_overrides.clear()


def test_role_request_and_admin_approval_flow():
    from app.db.memory import InMemoryRepository
    from app.dependencies import get_cognito_service, get_dynamo_repo
    from app.main import app
    from app.services.cognito_service import CognitoRoleService

    class FakeCognitoClient:
        def __init__(self):
            self.assigned: list[tuple[str, str, str]] = []

        def admin_add_user_to_group(self, UserPoolId: str, Username: str, GroupName: str):
            self.assigned.append((UserPoolId, Username, GroupName))

    repo = InMemoryRepository(seed=False)
    fake_cognito_client = FakeCognitoClient()
    cognito_svc = CognitoRoleService(
        settings=Settings(env="local", cognito_user_pool_id="ap-southeast-2_TEST"),
        client=fake_cognito_client,
    )
    app.dependency_overrides[get_dynamo_repo] = lambda: repo
    app.dependency_overrides[get_cognito_service] = lambda: cognito_svc
    try:
        c = TestClient(app)

        # Requester submits a Volunteer application
        r_submit = c.post(
            "/api/role-requests",
            headers={
                "X-Dev-User-Id": "user-sub-123",
                "X-Dev-User-Groups": "requester",
                "X-Dev-User-Email": "helper@example.com",
                "X-Dev-User-Name": "Aarav Sharma",
            },
            json={"requestedRole": "volunteer", "reason": "Have a car for winter deliveries"},
        )
        assert r_submit.status_code == 201
        assert r_submit.json()["status"] == "pending"
        assert r_submit.json()["requestedRole"] == "volunteer"

        # Non-admin CANNOT list or approve role requests
        r_forbid_list = c.get(
            "/api/role-requests",
            headers={"X-Dev-User-Id": "user-sub-123", "X-Dev-User-Groups": "requester"},
        )
        assert r_forbid_list.status_code == 403

        r_forbid_approve = c.patch(
            "/api/role-requests/user-sub-123",
            headers={"X-Dev-User-Id": "user-sub-123", "X-Dev-User-Groups": "requester"},
            json={"decision": "approved"},
        )
        assert r_forbid_approve.status_code == 403

        # User can check their own application status
        r_me = c.get(
            "/api/role-requests/me",
            headers={"X-Dev-User-Id": "user-sub-123", "X-Dev-User-Groups": "requester"},
        )
        assert r_me.status_code == 200
        assert r_me.json()["item"]["status"] == "pending"

        # Lead Admin lists & approves -> triggers live Cognito AdminAddUserToGroup
        r_list = c.get(
            "/api/role-requests",
            headers={"X-Dev-User-Id": "admin-sub-1", "X-Dev-User-Groups": "admin"},
        )
        assert r_list.status_code == 200
        assert len(r_list.json()["items"]) == 1

        r_approve = c.patch(
            "/api/role-requests/user-sub-123",
            headers={
                "X-Dev-User-Id": "admin-sub-1",
                "X-Dev-User-Groups": "admin",
                "X-Dev-User-Email": "masterlaraib123+admin@gmail.com",
            },
            json={"decision": "approved"},
        )
        assert r_approve.status_code == 200
        assert r_approve.json()["status"] == "approved"
        assert fake_cognito_client.assigned == [("ap-southeast-2_TEST", "user-sub-123", "volunteer")]
    finally:
        app.dependency_overrides.clear()


def test_unassigned_user_blocked_and_cybersecurity_hardening():
    from app.db.memory import InMemoryRepository
    from app.dependencies import get_dynamo_repo
    from app.main import app

    repo = InMemoryRepository(seed=True)
    app.dependency_overrides[get_dynamo_repo] = lambda: repo
    try:
        c = TestClient(app)
        unassigned_headers = {
            "X-Dev-User-Id": "new-unassigned-user",
            "X-Dev-User-Groups": "",
            "X-Dev-User-Email": "newuser@example.com",
            "X-Dev-User-Name": "New User",
        }

        # Unassigned user CAN browse public requests & submit role application (including requester)
        r_browse = c.get("/api/requests", headers=unassigned_headers)
        assert r_browse.status_code == 200
        assert r_browse.headers.get("X-Content-Type-Options") == "nosniff"
        assert r_browse.headers.get("X-Frame-Options") == "DENY"

        r_apply = c.post(
            "/api/role-requests",
            headers=unassigned_headers,
            json={"requestedRole": "requester", "reason": "Need winter coats"},
        )
        assert r_apply.status_code == 201
        assert r_apply.json()["status"] == "pending"
        assert "no-store" in (r_apply.headers.get("Cache-Control") or "")

        # Unassigned user CANNOT perform ANY work action (strictly 403)
        assert (
            c.post(
                "/api/requests",
                headers=unassigned_headers,
                json={
                    "title": "Blocked request",
                    "category": "winter_clothing",
                    "description": "Should be blocked until role approved.",
                    "items": ["coat"],
                    "neighborhood": "Northside",
                },
            ).status_code
            == 403
        )
        assert (
            c.post(
                "/api/uploads/presign",
                headers=unassigned_headers,
                json={"filename": "note.png", "contentType": "image/png", "sizeBytes": 1000},
            ).status_code
            == 403
        )
        assert (
            c.post(
                "/api/ai/parse",
                headers=unassigned_headers,
                json={"text": "Need warm blankets urgently tonight"},
            ).status_code
            == 403
        )
        assert (
            c.post(
                "/api/geocode",
                headers=unassigned_headers,
                json={"query": "Delhi"},
            ).status_code
            == 403
        )
        assert (
            c.post(
                "/api/requests/req-001/pledge",
                headers=unassigned_headers,
                json={
                    "message": "Have blankets",
                    "offeredItems": ["blankets"],
                    "estimatedDropoffWindow": "Tomorrow",
                },
            ).status_code
            == 403
        )

        # Malformed URL path ID rejected (422)
        assert c.get("/api/requests/invalid$id!").status_code == 422

        # Cross-user attachmentKey IDOR rejected (403)
        r_idor = c.post(
            "/api/requests",
            headers={"X-Dev-User-Id": "req-user-a", "X-Dev-User-Groups": "requester"},
            json={
                "title": "IDOR attachment attempt",
                "category": "food",
                "description": "Attempting to reference another user's private upload.",
                "items": ["rice"],
                "neighborhood": "Northside",
                "attachmentKey": "uploads/other-user-b/private.png",
            },
        )
        assert r_idor.status_code == 403
    finally:
        app.dependency_overrides.clear()
