"""
Seed demo AidRequests and Pledges into DynamoDB for WarmthLink.
Usage:
    python scripts/seed_demo_data.py
Reads DYNAMODB_REQUESTS_TABLE, DYNAMODB_PLEDGES_TABLE, AWS_REGION, DYNAMODB_ENDPOINT_URL from env.
"""

import os
from datetime import datetime, timezone
from decimal import Decimal

import boto3

REQUESTS_TABLE = os.getenv("DYNAMODB_REQUESTS_TABLE", "warmthlink-aid-requests")
PLEDGES_TABLE = os.getenv("DYNAMODB_PLEDGES_TABLE", "warmthlink-pledges")
AWS_REGION = os.getenv("AWS_REGION", "us-east-1")
ENDPOINT_URL = os.getenv("DYNAMODB_ENDPOINT_URL") or None

DEMO_REQUESTS = [
    {
        "id": "req-demo-001",
        "requesterId": "demo-requester-1",
        "title": "Winter coats & thermal blankets for family of 4",
        "category": "winter_clothing",
        "description": "Two adult medium coats, two kids winter jackets (ages 6 and 9), and 3 heavy blankets needed before the cold snap.",
        "items": ["winter coats", "kids jackets", "thermal blankets"],
        "status": "verified",
        "urgencyAdvisory": "high",
        "advisory": True,
        "neighborhood": "North York",
        "approxLat": Decimal("43.76"),
        "approxLng": Decimal("-79.41"),
        "exactAddress": "120 Finch Ave W, Apt 402 (Private)",
        "contactNotes": "Call upon arrival at lobby",
        "createdAt": "2026-12-18T14:30:00Z",
        "updatedAt": "2026-12-18T15:00:00Z",
    },
    {
        "id": "req-demo-002",
        "requesterId": "demo-requester-2",
        "title": "Portable space heater & warm socks for senior",
        "category": "heating",
        "description": "Apartment radiator is under repair; an oil-filled space heater and wool socks would help through the week.",
        "items": ["space heater", "wool socks"],
        "status": "assigned",
        "assignedVolunteerId": "demo-volunteer-1",
        "urgencyAdvisory": "high",
        "advisory": True,
        "neighborhood": "Scarborough",
        "approxLat": Decimal("43.77"),
        "approxLng": Decimal("-79.26"),
        "exactAddress": "45 Ellesmere Rd, Unit 12 (Private)",
        "contactNotes": "Buzz #12",
        "createdAt": "2026-12-17T10:15:00Z",
        "updatedAt": "2026-12-18T09:00:00Z",
    },
    {
        "id": "req-demo-003",
        "requesterId": "demo-requester-3",
        "title": "Non-perishable groceries & baby formula",
        "category": "food",
        "description": "Looking for canned soups, rice, oats, and stage-2 infant formula.",
        "items": ["canned soup", "rice", "baby formula"],
        "status": "pending",
        "urgencyAdvisory": "medium",
        "advisory": True,
        "neighborhood": "Etobicoke",
        "approxLat": Decimal("43.62"),
        "approxLng": Decimal("-79.51"),
        "exactAddress": "880 Islington Ave (Private)",
        "createdAt": "2026-12-19T08:00:00Z",
        "updatedAt": "2026-12-19T08:00:00Z",
    },
    {
        "id": "req-demo-004",
        "requesterId": "demo-requester-4",
        "title": "Insulated sleeping bags for community shelter",
        "category": "shelter",
        "description": "Local warming hub needs 5 sub-zero sleeping bags for overnight guests.",
        "items": ["sleeping bags"],
        "status": "delivered",
        "assignedVolunteerId": "demo-volunteer-1",
        "urgencyAdvisory": "low",
        "advisory": True,
        "neighborhood": "Downtown East",
        "approxLat": Decimal("43.66"),
        "approxLng": Decimal("-79.37"),
        "exactAddress": "210 Dundas St E (Private)",
        "createdAt": "2026-12-15T18:00:00Z",
        "updatedAt": "2026-12-16T20:00:00Z",
    },
]

DEMO_PLEDGES = [
    {
        "id": "pledge-demo-001",
        "requestId": "req-demo-001",
        "donorId": "demo-donor-1",
        "message": "I have 2 adult winter coats and 2 clean wool blankets ready.",
        "offeredItems": ["2 adult coats", "2 wool blankets"],
        "estimatedDropoffWindow": "Tomorrow 5pm-7pm",
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
]


def main() -> None:
    kwargs = {"region_name": AWS_REGION}
    if ENDPOINT_URL:
        kwargs["endpoint_url"] = ENDPOINT_URL
    ddb = boto3.resource("dynamodb", **kwargs)

    req_table = ddb.Table(REQUESTS_TABLE)
    for item in DEMO_REQUESTS:
        req_table.put_item(Item=item)
        print(f"Seeded request: {item['id']} ({item['neighborhood']})")

    pledge_table = ddb.Table(PLEDGES_TABLE)
    for pledge in DEMO_PLEDGES:
        pledge_table.put_item(Item=pledge)
        print(f"Seeded pledge: {pledge['id']} -> {pledge['requestId']}")


if __name__ == "__main__":
    main()
