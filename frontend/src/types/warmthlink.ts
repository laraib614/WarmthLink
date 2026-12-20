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
  requesterId?: string;
  assignedVolunteerId?: string;
  attachmentKey?: string;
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
  contactNotes?: string;
  attachmentKey?: string;
}

export interface CreatePledgePayload {
  requestId: string;
  message: string;
  offeredItems: string[];
  estimatedDropoffWindow: string;
}

export interface UpdateRequestStatusPayload {
  requestId: string;
  status: RequestStatus;
  assignedVolunteerId?: string;
}

export interface StatsResponse {
  byCategory: { category: AidCategory; count: number }[];
  byStatus: { status: RequestStatus; count: number }[];
  totalRequests: number;
}

export interface AiParseRequest {
  text: string;
  languageHint?: string;
}

export interface AiParseResponse {
  title: string;
  category: AidCategory;
  items: string[];
  urgencyAdvisory: UrgencyLevel;
  summary: string;
  detectedLanguage: string;
  advisory: true;
}

export interface GeocodeRequest {
  query: string;
}

export interface GeocodeResponse {
  approxLat: number;
  approxLng: number;
  displayName: string;
}

export interface PresignUploadRequest {
  filename: string;
  contentType: string;
  sizeBytes: number;
}

export interface PresignUploadResponse {
  uploadUrl: string;
  fileKey: string;
  expiresIn: number;
}

export type RequestedRole = "requester" | "donor" | "volunteer" | "admin";
export type RoleRequestStatus = "pending" | "approved" | "rejected";

export interface RoleRequestItem {
  userSub: string;
  email: string;
  name: string;
  requestedRole: RequestedRole;
  reason?: string | null;
  status: RoleRequestStatus;
  createdAt: string;
  reviewedAt?: string | null;
  reviewedBy?: string | null;
}

export interface CreateRoleRequestPayload {
  requestedRole: RequestedRole;
  reason?: string;
}

export interface ReviewRoleRequestPayload {
  userSub: string;
  decision: "approved" | "rejected";
}
