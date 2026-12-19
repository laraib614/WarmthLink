import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useRequests } from "@/hooks/useRequests";
import { useStats } from "@/hooks/useStats";
import { useUpdateRequestStatus } from "@/hooks/useUpdateRequestStatus";
import type { PublicAidRequest } from "@/types/warmthlink";

export function AdminTriagePage() {
  const requestsQuery = useRequests();
  const statsQuery = useStats();
  const updateStatusMutation = useUpdateRequestStatus();

  const [volunteerInputs, setVolunteerInputs] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const items = requestsQuery.data?.items ?? [];
  const stats = statsQuery.data;

  function getStatusCount(status: string): number {
    return stats?.byStatus.find((entry) => entry.status === status)?.count ?? 0;
  }

  async function handleVerify(request: PublicAidRequest) {
    setFeedback(null);
    setActionError(null);
    try {
      await updateStatusMutation.mutateAsync({
        requestId: request.id,
        status: "verified",
      });
      setFeedback(`Verified "${request.title}". Donors can now pledge support.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not verify request.");
    }
  }

  async function handleAssignVolunteer(request: PublicAidRequest) {
    setFeedback(null);
    setActionError(null);
    const volunteerId = (volunteerInputs[request.id] ?? "").trim();
    if (!volunteerId) {
      setActionError("Enter a verified volunteer ID (e.g., dev-volunteer-001) before assigning.");
      return;
    }

    try {
      await updateStatusMutation.mutateAsync({
        requestId: request.id,
        status: "assigned",
        assignedVolunteerId: volunteerId,
      });
      setFeedback(`Assigned volunteer "${volunteerId}" to "${request.title}".`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not assign volunteer.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-navy">
          <ClipboardCheck className="h-6 w-6 text-primary" aria-hidden="true" />
          <h1 className="font-heading text-2xl font-bold sm:text-3xl">
            Admin & NGO Triage Console
          </h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Review incoming requests, verify need, and assign vetted volunteers. AI urgency tags are
          strictly advisory—humans make every allocation decision.
        </p>
      </div>

      {/* Real Aggregated Counts from /api/stats (No Fake Statistics) */}
      <section aria-label="Live request summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                <CardDescription>Total Active Records</CardDescription>
                <CardTitle className="text-2xl text-navy">{stats?.totalRequests ?? 0}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Pending Verification</CardDescription>
                <CardTitle className="text-2xl text-warning">{getStatusCount("pending")}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Verified / Assigned</CardDescription>
                <CardTitle className="text-2xl text-primary">
                  {getStatusCount("verified") + getStatusCount("assigned")}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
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
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Unable to Load Triage Queue</AlertTitle>
          <AlertDescription>
            {requestsQuery.error instanceof Error
              ? requestsQuery.error.message
              : "Request list could not be loaded."}
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Request Verification & Assignment Queue</CardTitle>
          <CardDescription>
            Verify pending submissions and assign a volunteer sub/ID so only that volunteer receives
            access to the exact delivery address.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {requestsQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No requests found in the system.
            </p>
          ) : (
            items.map((request) => (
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
                    <Badge
                      variant={
                        request.status === "delivered"
                          ? "success"
                          : request.status === "pending"
                            ? "warning"
                            : "secondary"
                      }
                      className="capitalize"
                    >
                      {request.status}
                    </Badge>
                    <Badge variant={request.urgencyAdvisory === "high" ? "danger" : "outline"}>
                      AI Advisory: {request.urgencyAdvisory}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Area: {request.neighborhood} · Category: {request.category.replace("_", " ")} ·
                    Items: {request.items.join(", ")}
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
                      Verify Request
                    </Button>
                  )}

                  {(request.status === "verified" || request.status === "pending") && (
                    <div className="flex flex-wrap items-end gap-2">
                      <div className="space-y-1">
                        <Label htmlFor={`assign-${request.id}`} className="text-xs">
                          Volunteer ID
                        </Label>
                        <Input
                          id={`assign-${request.id}`}
                          className="h-8 w-44 text-xs"
                          placeholder="e.g., dev-volunteer-001"
                          value={volunteerInputs[request.id] ?? ""}
                          onChange={(e) =>
                            setVolunteerInputs((prev) => ({
                              ...prev,
                              [request.id]: e.target.value,
                            }))
                          }
                        />
                      </div>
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
                    <Link to={`/requests/${request.id}`}>Inspect</Link>
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
