from datetime import datetime, timezone
from decimal import Decimal
from typing import Any

import boto3
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError

from app.core.config import Settings, get_settings


def _to_dynamo(value: Any) -> Any:
    """Convert floats recursively to Decimal for DynamoDB."""
    if isinstance(value, float):
        return Decimal(str(value))
    if isinstance(value, dict):
        return {k: _to_dynamo(v) for k, v in value.items() if v is not None}
    if isinstance(value, list):
        return [_to_dynamo(v) for v in value]
    return value


def _from_dynamo(value: Any) -> Any:
    """Convert Decimal values recursively back to int/float."""
    if isinstance(value, Decimal):
        return int(value) if value % 1 == 0 else float(value)
    if isinstance(value, dict):
        return {k: _from_dynamo(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_from_dynamo(v) for v in value]
    return value


class DynamoRepository:
    """Repository wrapping Amazon DynamoDB tables for AidRequests, Pledges, and RateLimits."""

    def __init__(self, settings: Settings | None = None, resource: Any = None):
        self.settings = settings or get_settings()
        self._resource = resource

    @property
    def resource(self) -> Any:
        if self._resource is None:
            kwargs: dict[str, Any] = {"region_name": self.settings.aws_region}
            if self.settings.dynamodb_endpoint_url:
                kwargs["endpoint_url"] = self.settings.dynamodb_endpoint_url
            self._resource = boto3.resource("dynamodb", **kwargs)
        return self._resource

    @property
    def requests_table(self) -> Any:
        return self.resource.Table(self.settings.dynamodb_requests_table)

    @property
    def pledges_table(self) -> Any:
        return self.resource.Table(self.settings.dynamodb_pledges_table)

    @property
    def rate_limits_table(self) -> Any:
        return self.resource.Table(self.settings.dynamodb_rate_limits_table)

    PUBLIC_PROJECTION = (
        "id, title, description, category, #items, #st, urgencyAdvisory, "
        "neighborhood, approxLat, approxLng, createdAt"
    )
    PUBLIC_ATTR_NAMES = {"#st": "status", "#items": "items"}

    def list_requests(
        self,
        category: str | None = None,
        status: str | None = None,
        urgency: str | None = None,
        search: str | None = None,
    ) -> list[dict[str, Any]]:
        # Defense-in-depth: public queries project ONLY non-PII fields so exactAddress/contactNotes
        # are never even read into memory during public listings.
        if status and status != "all":
            resp = self.requests_table.query(
                IndexName="StatusCreatedAtIndex",
                KeyConditionExpression=Key("status").eq(status),
                ProjectionExpression=self.PUBLIC_PROJECTION,
                ExpressionAttributeNames=self.PUBLIC_ATTR_NAMES,
                ScanIndexForward=False,
            )
            items = [_from_dynamo(i) for i in resp.get("Items", [])]
        elif category and category != "all":
            resp = self.requests_table.query(
                IndexName="CategoryCreatedAtIndex",
                KeyConditionExpression=Key("category").eq(category),
                ProjectionExpression=self.PUBLIC_PROJECTION,
                ExpressionAttributeNames=self.PUBLIC_ATTR_NAMES,
                ScanIndexForward=False,
            )
            items = [_from_dynamo(i) for i in resp.get("Items", [])]
        else:
            resp = self.requests_table.scan(
                ProjectionExpression=self.PUBLIC_PROJECTION,
                ExpressionAttributeNames=self.PUBLIC_ATTR_NAMES,
            )
            items = [_from_dynamo(i) for i in resp.get("Items", [])]
            items.sort(key=lambda x: x.get("createdAt", ""), reverse=True)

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
        return items

    def get_request(self, request_id: str) -> dict[str, Any] | None:
        resp = self.requests_table.get_item(Key={"id": request_id})
        item = resp.get("Item")
        return _from_dynamo(item) if item else None

    def create_request(self, item: dict[str, Any]) -> dict[str, Any]:
        self.requests_table.put_item(Item=_to_dynamo(item))
        return item

    def update_request_status(
        self,
        request_id: str,
        new_status: str,
        assigned_volunteer_id: str | None = None,
    ) -> dict[str, Any] | None:
        expr = "SET #st = :st, updatedAt = :ua"
        names = {"#st": "status"}
        values: dict[str, Any] = {
            ":st": new_status,
            ":ua": datetime.now(timezone.utc).isoformat(),
        }
        if assigned_volunteer_id is not None:
            expr += ", assignedVolunteerId = :vid"
            values[":vid"] = assigned_volunteer_id

        try:
            resp = self.requests_table.update_item(
                Key={"id": request_id},
                UpdateExpression=expr,
                ExpressionAttributeNames=names,
                ExpressionAttributeValues=values,
                ConditionExpression="attribute_exists(id)",
                ReturnValues="ALL_NEW",
            )
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                return None
            raise
        return _from_dynamo(resp["Attributes"])

    def create_pledge(self, item: dict[str, Any]) -> dict[str, Any]:
        self.pledges_table.put_item(Item=_to_dynamo(item))
        return item

    def get_stats(self) -> dict[str, Any]:
        resp = self.requests_table.scan(
            ProjectionExpression="category, #st",
            ExpressionAttributeNames={"#st": "status"},
        )
        items = resp.get("Items", [])
        cat_counts: dict[str, int] = {}
        status_counts: dict[str, int] = {}
        for item in items:
            cat = item.get("category", "other")
            st = item.get("status", "pending")
            cat_counts[cat] = cat_counts.get(cat, 0) + 1
            status_counts[st] = status_counts.get(st, 0) + 1

        return {
            "byCategory": [{"category": k, "count": v} for k, v in sorted(cat_counts.items())],
            "byStatus": [{"status": k, "count": v} for k, v in sorted(status_counts.items())],
            "totalRequests": len(items),
        }

    def check_and_increment_rate_limit(self, user_sub: str, daily_limit: int) -> bool:
        """
        Increment per-user daily AI counter in DynamoDB with TTL.
        Returns True if within limit, False if exceeded.
        """
        now = datetime.now(timezone.utc)
        day_key = now.strftime("%Y-%m-%d")
        pk = f"ai:{user_sub}:{day_key}"
        ttl = int(now.timestamp()) + 86400 * 2

        try:
            self.rate_limits_table.update_item(
                Key={"pk": pk},
                UpdateExpression="SET #cnt = if_not_exists(#cnt, :zero) + :one, #ttl = :ttl",
                ConditionExpression="attribute_not_exists(#cnt) OR #cnt < :limit",
                ExpressionAttributeNames={"#cnt": "count", "#ttl": "ttl"},
                ExpressionAttributeValues={
                    ":zero": 0,
                    ":one": 1,
                    ":limit": daily_limit,
                    ":ttl": ttl,
                },
            )
            return True
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                return False
            raise

    # ------------------------------------------------------------------
    # Role approval requests (stored in RateLimitsTable without TTL -> $0 extra tables)
    # ------------------------------------------------------------------
    @staticmethod
    def _role_req_pk(user_sub: str) -> str:
        return f"ROLE_REQ#{user_sub}"

    def upsert_role_request(self, record: dict[str, Any]) -> dict[str, Any]:
        item = {
            **record,
            "pk": self._role_req_pk(record["userSub"]),
            "recordType": "role_request",
        }
        self.rate_limits_table.put_item(Item=_to_dynamo(item))
        return record

    def get_role_request(self, user_sub: str) -> dict[str, Any] | None:
        resp = self.rate_limits_table.get_item(Key={"pk": self._role_req_pk(user_sub)})
        raw = resp.get("Item")
        if not raw or raw.get("recordType") != "role_request":
            return None
        cleaned = _from_dynamo(raw)
        cleaned.pop("pk", None)
        cleaned.pop("recordType", None)
        return cleaned

    def list_role_requests(self) -> list[dict[str, Any]]:
        resp = self.rate_limits_table.scan(
            FilterExpression="recordType = :rt",
            ExpressionAttributeValues={":rt": "role_request"},
        )
        items: list[dict[str, Any]] = []
        for raw in resp.get("Items", []):
            cleaned = _from_dynamo(raw)
            cleaned.pop("pk", None)
            cleaned.pop("recordType", None)
            items.append(cleaned)
        # Pending first, then newest first
        status_order = {"pending": 0, "approved": 1, "rejected": 2}
        items.sort(
            key=lambda x: (status_order.get(x.get("status", "pending"), 9), x.get("createdAt", "")),
        )
        # Keep newest pending on top while keeping pending ahead of reviewed
        pending = sorted([i for i in items if i.get("status") == "pending"], key=lambda x: x.get("createdAt", ""), reverse=True)
        reviewed = sorted([i for i in items if i.get("status") != "pending"], key=lambda x: x.get("reviewedAt") or x.get("createdAt", ""), reverse=True)
        return pending + reviewed

    def review_role_request(
        self,
        user_sub: str,
        decision: str,
        reviewed_by: str,
    ) -> dict[str, Any] | None:
        now = datetime.now(timezone.utc).isoformat()
        try:
            resp = self.rate_limits_table.update_item(
                Key={"pk": self._role_req_pk(user_sub)},
                UpdateExpression="SET #st = :st, reviewedAt = :ra, reviewedBy = :rb",
                ConditionExpression="attribute_exists(pk) AND recordType = :rt",
                ExpressionAttributeNames={"#st": "status"},
                ExpressionAttributeValues={
                    ":st": decision,
                    ":ra": now,
                    ":rb": reviewed_by,
                    ":rt": "role_request",
                },
                ReturnValues="ALL_NEW",
            )
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                return None
            raise
        cleaned = _from_dynamo(resp["Attributes"])
        cleaned.pop("pk", None)
        cleaned.pop("recordType", None)
        return cleaned
