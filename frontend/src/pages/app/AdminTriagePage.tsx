import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { CategorySummaryChart } from "@/components/shared/CategorySummaryChart";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorBanner } from "@/components/shared/ErrorBanner";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { UrgencyBadge } from "@/components/shared/UrgencyBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { useRequests } from "@/hooks/useRequests";
import { useReviewRoleRequest, useRoleRequestsList } from "@/hooks/useRoleRequests";
import { useStats } from "@/hooks/useStats";
import { useUpdateRequestStatus } from "@/hooks/useUpdateRequestStatus";
import { cn } from "@/lib/utils";
import type { PublicAidRequest, RequestStatus, RequestedRole } from "@/types/warmthlink";

const ROLE_DISPLAY_NAMES: Record<RequestedRole, string> = {
  requester: "Requester",
  donor: "Donor",
  volunteer: "Volunteer Driver",
  admin: "Coordinator",
};

type QueueTab = "all" | RequestStatus;

const QUEUE_TABS: { key: QueueTab; label: string }[] = [
  { key: "all", label: "All Requests" },
  { key: "pending", label: "Needs Review" },
  { key: "verified", label: "Ready to Assign" },
  { key: "assigned", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered" },
];

const VERIFIED_VOLUNTEERS = [
  { id: "dev-volunteer-001", label: "Amina Patel — Northside Driver" },
  { id: "dev-volunteer-002", label: "Marcus Chen — Eastside Driver" },
  { id: "dev-volunteer-003", label: "Sofia Morales — Midtown Driver" },
];

export function AdminTriagePage() {
  const { isCognitoConfigured } = useAuth();
  const requestsQuery = useRequests();
  const statsQuery = useStats();
  const roleRequestsQuery = useRoleRequestsList(true);
  const updateStatusMutation = useUpdateRequestStatus();
  const reviewRoleMutation = useReviewRoleRequest();

  const [activeTab, setActiveTab] = useState<QueueTab>("all");
  const [selectedVolunteers, setSelectedVolunteers] = useState<Record<string, string>>({});
  const [customVolunteerIds, setCustomVolunteerIds] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const items = requestsQuery.data?.items ?? [];
  const stats = statsQuery.data;
  const roleRequests = roleRequestsQuery.data ?? [];
  const pendingRoleRequests = roleRequests.filter((r) => r.status === "pending");

  const approvedLiveVolunteers = roleRequests
    .filter((r) => r.status === "approved" && r.requestedRole === "volunteer")
    .map((r) => ({ id: r.userSub, label: `${r.name} (${r.email})` }));

  const volunteerOptions = isCognitoConfigured
    ? [
        { id: "f9fe04a8-a081-70a8-2e61-ee51fcbf4548", label: "Amina Patel (Verified Volunteer)" },
        ...approvedLiveVolunteers.filter(
          (v) => v.id !== "f9fe04a8-a081-70a8-2e61-ee51fcbf4548"
        ),
      ]
    : VERIFIED_VOLUNTEERS;

  const filteredItems =
    activeTab === "all" ? items : items.filter((item) => item.status === activeTab);

  function getStatusCount(status: string): number {
    return stats?.byStatus.find((entry) => entry.status === status)?.count ?? 0;
  }

  function getTabCount(tab: QueueTab): number {
    if (tab === "all") return items.length;
    return items.filter((item) => item.status === tab).length;
  }

  async function handleVerify(request: PublicAidRequest) {
    setFeedback(null);
    setActionError(null);
    try {
      await updateStatusMutation.mutateAsync({
        requestId: request.id,
        status: "verified",
      });
      setFeedback(`Verified "${request.title}". Donors can now offer items for this request.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not verify this request.");
    }
  }

  async function handleRoleDecision(
    userSub: string,
    applicantName: string,
    role: RequestedRole,
    decision: "approved" | "rejected"
  ) {
    setFeedback(null);
    setActionError(null);
    try {
      await reviewRoleMutation.mutateAsync({ userSub, decision });
      setFeedback(
        decision === "approved"
          ? `Approved ${applicantName} for ${ROLE_DISPLAY_NAMES[role]} access. Their role will activate the next time they sign in.`
          : `Declined ${applicantName}'s ${ROLE_DISPLAY_NAMES[role]} application.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not process this role application."
      );
    }
  }

  async function handleAssignVolunteer(request: PublicAidRequest) {
    setFeedback(null);
    setActionError(null);

    const defaultPick = volunteerOptions[0]?.id ?? "__custom__";
    const picked = selectedVolunteers[request.id] ?? defaultPick;
    const volunteerId =
      picked === "__custom__" ? (customVolunteerIds[request.id] ?? "").trim() : picked;

    if (!volunteerId) {
      setActionError("Please select a volunteer or enter their account ID before assigning.");
      return;
    }

    const friendlyName =
      volunteerOptions.find((v) => v.id === volunteerId)?.label ?? volunteerId;

    try {
      await updateStatusMutation.mutateAsync({
        requestId: request.id,
        status: "assigned",
        assignedVolunteerId: volunteerId,
      });
      setFeedback(`Assigned ${friendlyName} to "${request.title}".`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not assign volunteer.");
    }
  }

  return (
    <div className="bg-background">
      {/* Distinct Mist Header */}
      <section className="border-b border-border bg-mist/70">
        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-navy">
                <ClipboardCheck className="h-4 w-4 text-coral" aria-hidden="true" />
                <span>Coordinator Workspace</span>
              </p>
              <h1 className="font-heading text-2xl font-bold text-navy sm:text-3xl">
                Coordinator Desk
              </h1>
              <p className="max-w-2xl text-sm text-slate">
                Review incoming requests, confirm what is needed, and assign verified volunteers.
              </p>
            </div>
            <Link
              to="/requests/new"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:text-coral"
            >
              <span>Add Request for a Neighbour</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        {/* Borderless Summary Strip */}
        <section aria-label="Request summary">
          {statsQuery.isLoading ? (
            <div className="grid gap-6 sm:grid-cols-4">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-y-5 border-b border-border pb-6 sm:grid-cols-4 sm:divide-x sm:divide-border">
              <div className="sm:pr-6">
                <div className="font-heading text-2xl font-bold text-navy">
                  {stats?.totalRequests ?? 0}
                </div>
                <div className="text-xs font-medium text-slate">Total Requests</div>
              </div>
              <div className="sm:px-6">
                <div className="font-heading text-2xl font-bold text-warning">
                  {getStatusCount("pending")}
                </div>
                <div className="text-xs font-medium text-slate">Needs Review</div>
              </div>
              <div className="sm:px-6">
                <div className="font-heading text-2xl font-bold text-coral">
                  {getStatusCount("verified") + getStatusCount("assigned")}
                </div>
                <div className="text-xs font-medium text-slate">In Progress</div>
              </div>
              <div className="sm:pl-6">
                <div className="font-heading text-2xl font-bold text-success">
                  {getStatusCount("delivered")}
                </div>
                <div className="text-xs font-medium text-slate">Delivered</div>
              </div>
            </div>
          )}
        </section>

        {feedback && (
          <Alert variant="success">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <AlertDescription>{feedback}</AlertDescription>
          </Alert>
        )}

        {actionError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            <AlertDescription>{actionError}</AlertDescription>
          </Alert>
        )}

        {requestsQuery.isError && (
          <ErrorBanner
            title="Could not load requests"
            message={
              requestsQuery.error instanceof Error
                ? requestsQuery.error.message
                : "Please try refreshing the queue."
            }
            onRetry={() => void requestsQuery.refetch()}
          />
        )}

        {/* Account Role Approval Queue (Lead Coordinator Control) */}
        <section aria-labelledby="role-approvals-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-coral" aria-hidden="true" />
              <h2 id="role-approvals-heading" className="font-heading text-lg font-bold text-navy">
                Account Role Approvals
              </h2>
              {pendingRoleRequests.length > 0 && (
                <span className="rounded-full bg-amber/20 px-2.5 py-0.5 text-xs font-semibold text-warning">
                  {pendingRoleRequests.length} pending
                </span>
              )}
            </div>
            <p className="text-xs text-slate">
              Approve or decline Requester, Donor, Volunteer Driver, and Coordinator role requests.
            </p>
          </div>

          {roleRequestsQuery.isLoading ? (
            <Skeleton className="h-20 w-full rounded-xl" />
          ) : roleRequests.length === 0 ? (
            <div className="rounded-xl border border-border/80 bg-card px-5 py-6 text-sm text-slate shadow-xs">
              No account role applications yet. When new members request Donor, Volunteer, or
              Coordinator access, they will appear here for your approval.
            </div>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
              {roleRequests.map((app) => (
                <div
                  key={app.userSub}
                  className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-heading text-sm font-bold text-navy">{app.name}</span>
                      <span className="text-xs text-slate">{app.email}</span>
                      <span className="text-xs font-semibold text-coral">
                        · Requests {ROLE_DISPLAY_NAMES[app.requestedRole]}
                      </span>
                    </div>
                    {app.reason && <p className="text-xs text-slate">Note: {app.reason}</p>}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {app.status === "pending" ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          disabled={reviewRoleMutation.isPending}
                          onClick={() =>
                            void handleRoleDecision(
                              app.userSub,
                              app.name,
                              app.requestedRole,
                              "approved"
                            )
                          }
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Approve</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={reviewRoleMutation.isPending}
                          onClick={() =>
                            void handleRoleDecision(
                              app.userSub,
                              app.name,
                              app.requestedRole,
                              "rejected"
                            )
                          }
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Decline</span>
                        </Button>
                      </>
                    ) : (
                      <span
                        className={`text-xs font-semibold ${
                          app.status === "approved" ? "text-success" : "text-danger"
                        }`}
                      >
                        {app.status === "approved" ? "Approved" : "Declined"}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Underline Tabs + Clean Flat Divided Queue (Zero Box-Inside-Box) */}
        <section className="space-y-4">
          <div
            className="flex gap-6 overflow-x-auto border-b border-border"
            role="tablist"
            aria-label="Filter queue by status"
          >
            {QUEUE_TABS.map((tab) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    "inline-flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 pb-2.5 text-sm font-semibold transition-colors",
                    isSelected
                      ? "border-coral text-navy"
                      : "border-transparent text-slate hover:text-navy"
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="text-xs font-normal text-slate">({getTabCount(tab.key)})</span>
                </button>
              );
            })}
          </div>

          {requestsQuery.isLoading ? (
            <LoadingSkeleton variant="list" count={3} label="Loading review queue..." />
          ) : filteredItems.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="Nothing in this tab right now"
              description="Switch to another tab above to view other community requests."
              actionLabel={activeTab !== "all" ? "Show All Requests" : undefined}
              onAction={activeTab !== "all" ? () => setActiveTab("all") : undefined}
            />
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
              {filteredItems.map((request) => {
                const defaultPick = volunteerOptions[0]?.id ?? "__custom__";
                const selectedVal = selectedVolunteers[request.id] ?? defaultPick;
                return (
                  <div
                    key={request.id}
                    className="flex flex-col justify-between gap-4 px-5 py-5 lg:flex-row lg:items-center"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          to={`/requests/${request.id}`}
                          className="font-heading text-base font-bold text-navy hover:text-coral"
                        >
                          {request.title}
                        </Link>
                        <StatusBadge status={request.status} />
                        <UrgencyBadge urgency={request.urgencyAdvisory} />
                      </div>
                      <p className="text-xs text-slate">
                        <strong className="text-navy">{request.neighborhood}</strong> ·{" "}
                        {request.items.join(", ")}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-end gap-3">
                      {request.status === "pending" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={updateStatusMutation.isPending}
                          onClick={() => void handleVerify(request)}
                        >
                          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                          Approve &amp; Verify
                        </Button>
                      )}

                      {(request.status === "verified" || request.status === "pending") && (
                        <div className="flex flex-wrap items-end gap-2">
                          <div className="space-y-1">
                            <Label htmlFor={`assign-${request.id}`} className="text-xs text-slate">
                              Assign Volunteer
                            </Label>
                            <select
                              id={`assign-${request.id}`}
                              value={selectedVal}
                              onChange={(e) =>
                                setSelectedVolunteers((prev) => ({
                                  ...prev,
                                  [request.id]: e.target.value,
                                }))
                              }
                              className="flex h-8 rounded-md border border-input bg-card px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                            >
                              {volunteerOptions.map((vol) => (
                                <option key={vol.id} value={vol.id}>
                                  {vol.label}
                                </option>
                              ))}
                              <option value="__custom__">Other volunteer account...</option>
                            </select>
                          </div>

                          {selectedVal === "__custom__" && (
                            <div className="space-y-1">
                              <Label htmlFor={`custom-vol-${request.id}`} className="text-xs">
                                Volunteer Account ID
                              </Label>
                              <Input
                                id={`custom-vol-${request.id}`}
                                className="h-8 w-40 text-xs"
                                placeholder="Enter volunteer ID"
                                value={customVolunteerIds[request.id] ?? ""}
                                onChange={(e) =>
                                  setCustomVolunteerIds((prev) => ({
                                    ...prev,
                                    [request.id]: e.target.value,
                                  }))
                                }
                              />
                            </div>
                          )}

                          <Button
                            type="button"
                            size="sm"
                            disabled={updateStatusMutation.isPending}
                            onClick={() => void handleAssignVolunteer(request)}
                          >
                            <UserPlus className="h-4 w-4" aria-hidden="true" />
                            Assign
                          </Button>
                        </div>
                      )}

                      <Link
                        to={`/requests/${request.id}`}
                        className="inline-flex h-8 items-center gap-1 text-xs font-semibold text-navy hover:text-coral"
                      >
                        <span>Details</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Community Breakdown Chart */}
        <CategorySummaryChart
          title="Needs by Category"
          description="Overview of what neighbours are requesting most across the community."
        />
      </div>
    </div>
  );
}
