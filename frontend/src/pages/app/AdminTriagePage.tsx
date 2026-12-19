import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { CategorySummaryChart } from "@/components/shared/CategorySummaryChart";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorBanner } from "@/components/shared/ErrorBanner";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { UrgencyBadge } from "@/components/shared/UrgencyBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { useRequests } from "@/hooks/useRequests";
import { useStats } from "@/hooks/useStats";
import { useUpdateRequestStatus } from "@/hooks/useUpdateRequestStatus";
import { cn } from "@/lib/utils";
import type { PublicAidRequest, RequestStatus } from "@/types/warmthlink";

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
  const updateStatusMutation = useUpdateRequestStatus();

  const [activeTab, setActiveTab] = useState<QueueTab>("all");
  const [selectedVolunteers, setSelectedVolunteers] = useState<Record<string, string>>({});
  const [customVolunteerIds, setCustomVolunteerIds] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const items = requestsQuery.data?.items ?? [];
  const stats = statsQuery.data;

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

  async function handleAssignVolunteer(request: PublicAidRequest) {
    setFeedback(null);
    setActionError(null);

    const defaultPick = isCognitoConfigured ? "__custom__" : VERIFIED_VOLUNTEERS[0].id;
    const picked = selectedVolunteers[request.id] ?? defaultPick;
    const volunteerId =
      picked === "__custom__" ? (customVolunteerIds[request.id] ?? "").trim() : picked;

    if (!volunteerId) {
      setActionError("Please select a volunteer or enter their account ID before assigning.");
      return;
    }

    const friendlyName =
      VERIFIED_VOLUNTEERS.find((v) => v.id === volunteerId)?.label ?? volunteerId;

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
      {/* Distinct Mist-Blue Coordinator Desk Header */}
      <section className="border-b border-border bg-mist/70">
        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-navy">
                <ClipboardCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Coordinator Workspace</span>
              </div>
              <h1 className="font-heading text-2xl font-bold text-navy sm:text-3xl">
                Coordinator Desk
              </h1>
              <p className="max-w-2xl text-sm text-slate">
                Review incoming neighbor requests, confirm what is needed, and assign a verified
                volunteer for safe delivery. Priority badges are suggestions only—you make every
                decision.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link to="/requests/new">Add Request on Behalf of Neighbor</Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* Real Aggregated Counts */}
        <section aria-label="Request summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statsQuery.isLoading ? (
            <>
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </>
          ) : (
            <>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Total Requests</CardDescription>
                  <CardTitle className="text-2xl text-navy">{stats?.totalRequests ?? 0}</CardTitle>
                </CardHeader>
              </Card>
              <Card className="border-warning/30">
                <CardHeader className="pb-2">
                  <CardDescription>Needs Review</CardDescription>
                  <CardTitle className="text-2xl text-warning">
                    {getStatusCount("pending")}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card className="border-coral/30">
                <CardHeader className="pb-2">
                  <CardDescription>In Progress</CardDescription>
                  <CardTitle className="text-2xl text-primary">
                    {getStatusCount("verified") + getStatusCount("assigned")}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card className="border-success/30">
                <CardHeader className="pb-2">
                  <CardDescription>Delivered</CardDescription>
                  <CardTitle className="text-2xl text-success">
                    {getStatusCount("delivered")}
                  </CardTitle>
                </CardHeader>
              </Card>
            </>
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

        {/* Tabbed Verification & Assignment Queue */}
        <Card>
          <CardHeader className="space-y-4 border-b border-border/70">
            <div>
              <CardTitle>Review &amp; Assignment Queue</CardTitle>
              <CardDescription>
                Switch tabs to focus on pending reviews, ready requests, or active deliveries.
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter queue by status">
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
                      "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                      isSelected
                        ? "border-navy bg-navy text-white"
                        : "border-border bg-cream/60 text-navy hover:bg-peach"
                    )}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px]",
                        isSelected ? "bg-white/20 text-white" : "bg-card text-slate"
                      )}
                    >
                      {getTabCount(tab.key)}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardHeader>

          <CardContent className="space-y-4 pt-5">
            {requestsQuery.isLoading ? (
              <LoadingSkeleton variant="list" count={3} label="Loading review queue..." />
            ) : filteredItems.length === 0 ? (
              <EmptyState
                icon={ClipboardCheck}
                title="Nothing in this tab right now"
                description="Try switching to another status tab above to view other community requests."
                actionLabel={activeTab !== "all" ? "Show All Requests" : undefined}
                onAction={activeTab !== "all" ? () => setActiveTab("all") : undefined}
              />
            ) : (
              filteredItems.map((request) => {
                const defaultPick = isCognitoConfigured ? "__custom__" : VERIFIED_VOLUNTEERS[0].id;
                const selectedVal = selectedVolunteers[request.id] ?? defaultPick;
                return (
                  <div
                    key={request.id}
                    className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-cream/40 p-4 lg:flex-row lg:items-center"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/requests/${request.id}`}
                          className="font-heading text-base font-semibold text-navy hover:text-primary hover:underline"
                        >
                          {request.title}
                        </Link>
                        <StatusBadge status={request.status} />
                        <UrgencyBadge urgency={request.urgencyAdvisory} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Neighborhood: <strong className="text-navy">{request.neighborhood}</strong>{" "}
                        · Needed: {request.items.join(", ")}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-end gap-2">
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
                            <Label htmlFor={`assign-${request.id}`} className="text-xs">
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
                              {VERIFIED_VOLUNTEERS.map((vol) => (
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

                      <Button asChild size="sm" variant="outline">
                        <Link to={`/requests/${request.id}`}>View Details</Link>
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Community Breakdown Chart */}
        <CategorySummaryChart
          title="Needs by Category"
          description="Overview of what neighbors are requesting most across the community."
        />
      </div>
    </div>
  );
}
