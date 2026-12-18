import type { PublicAidRequest, StatsResponse } from "@/types/warmthlink";

export const MOCK_REQUESTS: PublicAidRequest[] = [
  {
    id: "req-001",
    title: "Warm blankets and winter coats for family of four",
    description:
      "Recently relocated family needs insulated blankets and adult/child winter jackets before temperatures drop this weekend.",
    category: "winter_clothing",
    items: ["2 adult coats", "2 child coats", "4 thermal blankets"],
    status: "verified",
    urgencyAdvisory: "high",
    advisory: true,
    neighborhood: "Northside Community District",
    approxLat: 40.758,
    approxLng: -73.985,
    createdAt: "2026-12-17T10:30:00Z",
  },
  {
    id: "req-002",
    title: "Weekly pantry essentials and infant formula",
    description:
      "Elderly caregiver looking after twin infants needs non-perishable groceries and stage-1 formula.",
    category: "food",
    items: ["Infant formula", "Rice & lentils", "Canned vegetables"],
    status: "pending",
    urgencyAdvisory: "medium",
    advisory: true,
    neighborhood: "Riverview East",
    approxLat: 40.742,
    approxLng: -73.972,
    createdAt: "2026-12-17T14:15:00Z",
  },
  {
    id: "req-003",
    title: "Portable space heater & thermal socks",
    description:
      "Heating unit is under repair; temporary safe electric space heater and warm socks needed for senior resident.",
    category: "heating",
    items: ["1 tip-over safe heater", "Thermal wool socks"],
    status: "assigned",
    urgencyAdvisory: "high",
    advisory: true,
    neighborhood: "Oakwood Heights",
    approxLat: 40.769,
    approxLng: -73.961,
    createdAt: "2026-12-16T18:00:00Z",
  },
  {
    id: "req-004",
    title: "First-aid supplies and thermometer",
    description:
      "Community volunteer hub restocking basic over-the-counter first-aid kits for local outreach.",
    category: "medical",
    items: ["Digital thermometer", "Bandages", "Antiseptic wipes"],
    status: "delivered",
    urgencyAdvisory: "low",
    advisory: true,
    neighborhood: "Midtown West",
    approxLat: 40.754,
    approxLng: -73.994,
    createdAt: "2026-12-15T09:00:00Z",
  },
];

export const MOCK_STATS: StatsResponse = {
  totalRequests: MOCK_REQUESTS.length,
  byCategory: [
    { category: "winter_clothing", count: 1 },
    { category: "food", count: 1 },
    { category: "heating", count: 1 },
    { category: "medical", count: 1 },
  ],
  byStatus: [
    { status: "pending", count: 1 },
    { status: "verified", count: 1 },
    { status: "assigned", count: 1 },
    { status: "delivered", count: 1 },
  ],
};
