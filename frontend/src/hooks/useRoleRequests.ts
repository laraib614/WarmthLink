import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/apiClient";
import { envConfig } from "@/lib/env";
import type {
  CreateRoleRequestPayload,
  RequestedRole,
  ReviewRoleRequestPayload,
  RoleRequestItem,
} from "@/types/warmthlink";

const PENDING_ROLE_PREFIX = "warmthlink_pending_role:";

// Dev-mode in-memory store so unit tests and mock runs stay self-contained
const mockRoleRequests = new Map<string, RoleRequestItem>();

export function savePendingRoleApplication(
  email: string,
  requestedRole: RequestedRole,
  reason?: string
): void {
  if (typeof window === "undefined") return;
  const key = `${PENDING_ROLE_PREFIX}${email.trim().toLowerCase()}`;
  window.localStorage.setItem(
    key,
    JSON.stringify({ requestedRole, reason: reason?.trim() || undefined })
  );
}

export function consumePendingRoleApplication(
  email: string
): CreateRoleRequestPayload | null {
  if (typeof window === "undefined") return null;
  const key = `${PENDING_ROLE_PREFIX}${email.trim().toLowerCase()}`;
  const raw = window.localStorage.getItem(key);
  if (!raw) return null;
  window.localStorage.removeItem(key);
  try {
    const parsed = JSON.parse(raw) as Partial<CreateRoleRequestPayload>;
    if (
      parsed.requestedRole === "requester" ||
      parsed.requestedRole === "donor" ||
      parsed.requestedRole === "volunteer" ||
      parsed.requestedRole === "admin"
    ) {
      return {
        requestedRole: parsed.requestedRole,
        reason: typeof parsed.reason === "string" ? parsed.reason : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function useMyRoleRequest(enabled = true) {
  return useQuery<RoleRequestItem | null>({
    queryKey: ["my-role-request"],
    enabled,
    queryFn: async () => {
      if (envConfig.useMockApi) {
        return Array.from(mockRoleRequests.values())[0] ?? null;
      }
      const res = await apiRequest<{ item: RoleRequestItem | null }>("/api/role-requests/me", {
        requireAuth: true,
      });
      return res.item;
    },
  });
}

export function useRoleRequestsList(enabled = true) {
  return useQuery<RoleRequestItem[]>({
    queryKey: ["role-requests"],
    enabled,
    queryFn: async () => {
      if (envConfig.useMockApi) {
        return Array.from(mockRoleRequests.values());
      }
      const res = await apiRequest<{ items: RoleRequestItem[] }>("/api/role-requests", {
        requireAuth: true,
      });
      return res.items;
    },
  });
}

export async function submitRoleRequestApi(
  payload: CreateRoleRequestPayload
): Promise<RoleRequestItem> {
  if (envConfig.useMockApi) {
    const record: RoleRequestItem = {
      userSub: "dev-requester-001",
      email: "sarah@community.warmthlink.org",
      name: "Sarah Al-Mansoor",
      requestedRole: payload.requestedRole,
      reason: payload.reason ?? null,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    mockRoleRequests.set(record.userSub, record);
    return record;
  }

  return apiRequest<RoleRequestItem>("/api/role-requests", {
    method: "POST",
    body: payload,
    requireAuth: true,
  });
}

export function useSubmitRoleRequest() {
  const queryClient = useQueryClient();

  return useMutation<RoleRequestItem, Error, CreateRoleRequestPayload>({
    mutationFn: submitRoleRequestApi,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["my-role-request"] });
      void queryClient.invalidateQueries({ queryKey: ["role-requests"] });
    },
  });
}

export function useReviewRoleRequest() {
  const queryClient = useQueryClient();

  return useMutation<RoleRequestItem, Error, ReviewRoleRequestPayload>({
    mutationFn: async ({ userSub, decision }) => {
      if (envConfig.useMockApi) {
        const existing = mockRoleRequests.get(userSub);
        if (!existing) {
          throw new Error("Role application not found.");
        }
        const updated: RoleRequestItem = {
          ...existing,
          status: decision,
          reviewedAt: new Date().toISOString(),
          reviewedBy: "Lead Coordinator",
        };
        mockRoleRequests.set(userSub, updated);
        return updated;
      }

      return apiRequest<RoleRequestItem>(`/api/role-requests/${encodeURIComponent(userSub)}`, {
        method: "PATCH",
        body: { decision },
        requireAuth: true,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["role-requests"] });
      void queryClient.invalidateQueries({ queryKey: ["my-role-request"] });
    },
  });
}
