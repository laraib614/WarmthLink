export type UserRole = "requester" | "donor" | "volunteer" | "admin";

export type RequestStatus = "pending" | "verified" | "assigned" | "delivered";

export type UrgencyLevel = "low" | "medium" | "high";

export type AidCategory =
  | "winter_clothing"
  | "food"
  | "shelter"
  | "medical"
  | "heating"
  | "other";

export interface PublicAidRequest {
  id: string;
  title: string;
  description: string;
  category: AidCategory;
  items: string[];
  status: RequestStatus;
  urgencyAdvisory: UrgencyLevel;
  advisory: true;
  neighborhood: string;
  approxLat: number;
  approxLng: number;
  createdAt: string;
}

export interface DeliveryDetails {
  exactAddress: string;
  contactNotes?: string;
}

export interface AidRequestDetail extends PublicAidRequest {
  assignedVolunteerId?: string;
  deliveryDetails?: DeliveryDetails;
}

export interface RequestFiltersState {
  search?: string;
  category?: AidCategory | "all";
  status?: RequestStatus | "all";
  urgency?: UrgencyLevel | "all";
}

export interface CreateAidRequestPayload {
  title: string;
  category: AidCategory;
  description: string;
  items: string[];
  neighborhood: string;
  urgencyNote?: string;
  approxLat?: number;
  approxLng?: number;
  exactAddress?: string;
  attachmentKey?: string;
}

export interface CreatePledgePayload {
  requestId: string;
  message: string;
  offeredItems: string[];
  estimatedDropoffWindow: string;
}

export interface StatsResponse {
  byCategory: { category: AidCategory; count: number }[];
  byStatus: { status: RequestStatus; count: number }[];
  totalRequests: number;
}
