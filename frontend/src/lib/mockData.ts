import type { AuthUser } from "@/lib/auth";
import type {
  AidCategory,
  AidRequestDetail,
  CreateAidRequestPayload,
  PublicAidRequest,
  RequestStatus,
  StatsResponse,
  UpdateRequestStatusPayload,
} from "@/types/warmthlink";

interface MockStoredRequest extends AidRequestDetail {
  privateDelivery: {
    exactAddress: string;
    contactNotes?: string;
  };
}

const INITIAL_RECORDS: MockStoredRequest[] = [
  {
    id: "req-001",
    requesterId: "dev-requester-001",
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
    privateDelivery: {
      exactAddress: "214 Maplewood Ave, Apt 3B, Northside",
      contactNotes: "Ring buzzer 3B after 4 PM.",
    },
  },
  {
    id: "req-002",
    requesterId: "dev-requester-002",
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
    privateDelivery: {
      exactAddress: "88 Riverview Terrace, Ground Floor",
      contactNotes: "Side entrance near the community garden.",
    },
  },
  {
    id: "req-003",
    requesterId: "dev-requester-003",
    assignedVolunteerId: "dev-volunteer-001",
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
    privateDelivery: {
      exactAddress: "409 Oakwood Crest, Unit 12",
      contactNotes: "Call volunteer coordinator upon arrival at lobby.",
    },
  },
  {
    id: "req-004",
    requesterId: "dev-requester-004",
    assignedVolunteerId: "dev-volunteer-001",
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
    privateDelivery: {
      exactAddress: "55 West 42nd St, Community Room B",
      contactNotes: "Front desk accepts outreach boxes.",
    },
  },
];

let mockStore: MockStoredRequest[] = INITIAL_RECORDS.map((r) => ({ ...r }));

function toPublicRequest(record: MockStoredRequest): PublicAidRequest {
  return {
    id: record.id,
    title: record.title,
    description: record.description,
    category: record.category,
    items: [...record.items],
    status: record.status,
    urgencyAdvisory: record.urgencyAdvisory,
    advisory: true,
    neighborhood: record.neighborhood,
    approxLat: record.approxLat,
    approxLng: record.approxLng,
    createdAt: record.createdAt,
  };
}

export function listMockPublicRequests(): PublicAidRequest[] {
  return mockStore.map(toPublicRequest);
}

/**
 * Mirrors server-side location privacy enforcement:
 * Exact delivery details are stripped unless the user is an Admin,
 * the explicitly assigned Volunteer, or the Request owner.
 */
export function getMockRequestDetail(
  id: string,
  viewer: AuthUser | null
): AidRequestDetail | null {
  const record = mockStore.find((item) => item.id === id);
  if (!record) return null;

  const isAuthorizedForAddress = Boolean(
    viewer &&
      (viewer.roles.includes("admin") ||
        (viewer.roles.includes("volunteer") &&
          record.assignedVolunteerId &&
          record.assignedVolunteerId === viewer.sub) ||
        record.requesterId === viewer.sub)
  );

  return {
    ...toPublicRequest(record),
    requesterId: record.requesterId,
    assignedVolunteerId: record.assignedVolunteerId,
    attachmentKey: record.attachmentKey,
    ...(isAuthorizedForAddress ? { deliveryDetails: { ...record.privateDelivery } } : {}),
  };
}

export function addMockRequest(
  payload: CreateAidRequestPayload,
  requesterSub = "dev-requester-001"
): PublicAidRequest {
  const lat = Number((payload.approxLat ?? 40.75).toFixed(2));
  const lng = Number((payload.approxLng ?? -73.98).toFixed(2));

  const created: MockStoredRequest = {
    id: `req-${Date.now()}`,
    requesterId: requesterSub,
    title: payload.title.trim(),
    description: payload.description.trim(),
    category: payload.category,
    items: payload.items.filter(Boolean),
    status: "pending",
    urgencyAdvisory: "medium",
    advisory: true,
    neighborhood: payload.neighborhood.trim(),
    approxLat: lat,
    approxLng: lng,
    createdAt: new Date().toISOString(),
    attachmentKey: payload.attachmentKey,
    privateDelivery: {
      exactAddress: payload.exactAddress?.trim() || "Provided privately to assigned volunteer",
      contactNotes: payload.contactNotes?.trim() || undefined,
    },
  };

  mockStore = [created, ...mockStore];
  return toPublicRequest(created);
}

export function updateMockRequestStatus(
  payload: UpdateRequestStatusPayload
): AidRequestDetail | null {
  const idx = mockStore.findIndex((item) => item.id === payload.requestId);
  if (idx === -1) return null;

  const updated: MockStoredRequest = {
    ...mockStore[idx],
    status: payload.status,
    ...(payload.assignedVolunteerId !== undefined
      ? { assignedVolunteerId: payload.assignedVolunteerId }
      : {}),
  };
  mockStore = [
    ...mockStore.slice(0, idx),
    updated,
    ...mockStore.slice(idx + 1),
  ];

  return {
    ...toPublicRequest(updated),
    assignedVolunteerId: updated.assignedVolunteerId,
  };
}

export function computeMockStats(): StatsResponse {
  const categoryCounts = new Map<AidCategory, number>();
  const statusCounts = new Map<RequestStatus, number>();

  for (const item of mockStore) {
    categoryCounts.set(item.category, (categoryCounts.get(item.category) ?? 0) + 1);
    statusCounts.set(item.status, (statusCounts.get(item.status) ?? 0) + 1);
  }

  return {
    totalRequests: mockStore.length,
    byCategory: Array.from(categoryCounts.entries()).map(([category, count]) => ({
      category,
      count,
    })),
    byStatus: Array.from(statusCounts.entries()).map(([status, count]) => ({
      status,
      count,
    })),
  };
}

export function resetMockStore(): void {
  mockStore = INITIAL_RECORDS.map((r) => ({ ...r }));
}

// Backwards-compatible exports for Member 3's initial reference
export const MOCK_REQUESTS: PublicAidRequest[] = listMockPublicRequests();
export const MOCK_STATS: StatsResponse = computeMockStats();
