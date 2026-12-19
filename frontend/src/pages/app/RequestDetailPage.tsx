import { useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartHandshake,
  Lock,
  MapPin,
  PackageCheck,
} from "lucide-react";
import { PledgeFormModal } from "@/components/forms/PledgeFormModal";
import { PrivacyAreaMap } from "@/components/map/PrivacyAreaMap";
import { CategoryChip } from "@/components/shared/CategoryChip";
import { ErrorBanner } from "@/components/shared/ErrorBanner";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { UrgencyBadge } from "@/components/shared/UrgencyBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/context/AuthContext";
import { useCreatePledge } from "@/hooks/useCreatePledge";
import { useRequestDetail } from "@/hooks/useRequestDetail";
import { useUpdateRequestStatus } from "@/hooks/useUpdateRequestStatus";

export function RequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { user, hasRole, isAuthenticated } = useAuth();
  const { data: request, isLoading, isError, error, refetch } = useRequestDetail(id);
  const updateStatusMutation = useUpdateRequestStatus();
  const pledgeMutation = useCreatePledge();

  const [revealAddress, setRevealAddress] = useState(false);
  const [pledgeOpen, setPledgeOpen] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const justCreated = Boolean((location.state as { justCreated?: boolean } | null)?.justCreated);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <LoadingSkeleton variant="detail" label="Loading aid request details..." />
      </div>
    );
  }

  if (isError || !request) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-12">
        <ErrorBanner
          title="Unable to Load Request"
          message={
            error instanceof Error ? error.message : "This aid request could not be found."
          }
          onRetry={() => void refetch()}
        />
        <Button asChild variant="outline">
          <Link to="/browse">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Requests
          </Link>
        </Button>
      </div>
    );
  }

  const canMarkDelivered =
    request.status === "assigned" &&
    Boolean(
      user &&
        (hasRole(["admin"]) ||
          (hasRole(["volunteer"]) && request.assignedVolunteerId === user.sub))
    );

  const canPledge =
    request.status !== "delivered" &&
    (request.status === "pending" || request.status === "verified") &&
    hasRole(["donor", "admin"]);

  async function handleMarkDelivered() {
    if (!request) return;
    setActionMessage(null);
    await updateStatusMutation.mutateAsync({
      requestId: request.id,
      status: "delivered",
    });
    setActionMessage("Delivery recorded as completed. Thank you for helping your community.");
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/browse">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Community Requests
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <CategoryChip category={request.category} />
          <StatusBadge status={request.status} />
          <UrgencyBadge urgency={request.urgencyAdvisory} />
        </div>
      </div>

      {justCreated && (
        <Alert variant="success">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Aid Request Submitted</AlertTitle>
          <AlertDescription>
            Your request is now in the review queue. Only your approximate neighborhood zone is
            visible publicly.
          </AlertDescription>
        </Alert>
      )}

      {actionMessage && (
        <Alert variant="success">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>{actionMessage}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl text-navy">{request.title}</CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {request.neighborhood} (approximate area)
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm leading-relaxed text-foreground">{request.description}</p>

          <div className="space-y-2">
            <h4 className="font-heading text-sm font-semibold text-navy">Needed Items</h4>
            <div className="flex flex-wrap gap-2">
              {request.items.map((item) => (
                <Badge key={item} variant="secondary">
                  {item}
                </Badge>
              ))}
            </div>
          </div>

          <Separator />

          <PrivacyAreaMap requests={[request]} heightClassName="h-[260px]" />

          {(canPledge || (!isAuthenticated && request.status !== "delivered")) && (
            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              {canPledge ? (
                <Button type="button" onClick={() => setPledgeOpen(true)}>
                  <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                  <span>Pledge Support</span>
                </Button>
              ) : (
                <Button asChild variant="secondary">
                  <Link to="/login" state={{ from: `/requests/${request.id}` }}>
                    Sign in as Donor to Pledge
                  </Link>
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Authorized-only Private Delivery Address Block */}
      {request.deliveryDetails ? (
        <Card className="border-success/30 bg-card">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-success" aria-hidden="true" />
                <CardTitle>Authorized Delivery Details</CardTitle>
              </div>
              <Badge variant="success">Private Access Granted</Badge>
            </div>
            <CardDescription>
              Visible only because you are the assigned volunteer, request owner, or NGO
              administrator. Never share or screenshot private addresses.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setRevealAddress((prev) => !prev)}
            >
              {revealAddress ? (
                <>
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                  Hide Exact Address
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  Reveal Private Delivery Address
                </>
              )}
            </Button>

            {revealAddress && (
              <div className="space-y-2 rounded-md border border-border bg-cream/70 p-4 text-sm">
                <div>
                  <span className="font-semibold text-navy">Exact Delivery Address:</span>{" "}
                  <span>{request.deliveryDetails.exactAddress}</span>
                </div>
                {request.deliveryDetails.contactNotes && (
                  <div>
                    <span className="font-semibold text-navy">Delivery Notes:</span>{" "}
                    <span>{request.deliveryDetails.contactNotes}</span>
                  </div>
                )}
              </div>
            )}

            {canMarkDelivered && (
              <div className="pt-2">
                <Button
                  type="button"
                  disabled={updateStatusMutation.isPending}
                  onClick={() => void handleMarkDelivered()}
                >
                  <PackageCheck className="h-4 w-4" aria-hidden="true" />
                  {updateStatusMutation.isPending ? "Recording delivery..." : "Mark as Delivered"}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Alert>
          <Lock className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Private Delivery Address Protected</AlertTitle>
          <AlertDescription>
            Exact street details are redacted on public views and released strictly to the verified
            volunteer assigned to deliver this request.
          </AlertDescription>
        </Alert>
      )}

      <PledgeFormModal
        open={pledgeOpen}
        onOpenChange={setPledgeOpen}
        request={request}
        isSubmitting={pledgeMutation.isPending}
        onSubmit={async (values) => {
          await pledgeMutation.mutateAsync(values);
        }}
      />
    </div>
  );
}
