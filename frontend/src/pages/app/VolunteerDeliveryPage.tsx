import { Link } from "react-router-dom";
import { Lock, MapPin, PackageCheck, Truck } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorBanner } from "@/components/shared/ErrorBanner";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { UrgencyBadge } from "@/components/shared/UrgencyBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { useRequests } from "@/hooks/useRequests";
import { useUpdateRequestStatus } from "@/hooks/useUpdateRequestStatus";

export function VolunteerDeliveryPage() {
  const { user } = useAuth();
  const assignedQuery = useRequests({ status: "assigned" });
  const deliveredQuery = useRequests({ status: "delivered" });
  const updateStatusMutation = useUpdateRequestStatus();

  const assignedItems = assignedQuery.data?.items ?? [];
  const deliveredItems = deliveredQuery.data?.items ?? [];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-navy">
          <Truck className="h-6 w-6 text-primary" aria-hidden="true" />
          <h1 className="font-heading text-2xl font-bold sm:text-3xl">
            Volunteer Delivery Queue
          </h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Signed in as <strong>{user?.name}</strong>. Open an assigned request to securely reveal
          the private delivery address and confirm completion.
        </p>
      </div>

      <Alert>
        <Lock className="h-4 w-4" aria-hidden="true" />
        <AlertTitle>Privacy & Safety Reminder</AlertTitle>
        <AlertDescription>
          Exact requester addresses are accessible only inside your assigned delivery detail page.
          Never share personal delivery details outside WarmthLink.
        </AlertDescription>
      </Alert>

      {assignedQuery.isError && (
        <ErrorBanner
          title="Failed to load assigned deliveries"
          message={
            assignedQuery.error instanceof Error
              ? assignedQuery.error.message
              : "Could not retrieve delivery assignments."
          }
          onRetry={() => void assignedQuery.refetch()}
        />
      )}

      <section className="space-y-3" aria-labelledby="active-deliveries-heading">
        <h2
          id="active-deliveries-heading"
          className="font-heading text-lg font-semibold text-navy"
        >
          Active Assigned Deliveries ({assignedItems.length})
        </h2>

        {assignedQuery.isLoading ? (
          <LoadingSkeleton variant="grid" count={2} label="Loading assigned deliveries..." />
        ) : assignedItems.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="No active deliveries assigned"
            description="Check back after an NGO coordinator assigns a verified community request to you."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {assignedItems.map((item) => (
              <Card key={item.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <CardTitle className="text-base">{item.title}</CardTitle>
                    <UrgencyBadge urgency={item.urgencyAdvisory} />
                  </div>
                  <CardDescription className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    {item.neighborhood}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {item.items.map((needed) => (
                      <Badge key={needed} variant="secondary">
                        {needed}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/requests/${item.id}`}>Open & Reveal Address</Link>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={updateStatusMutation.isPending}
                      onClick={() =>
                        void updateStatusMutation.mutateAsync({
                          requestId: item.id,
                          status: "delivered",
                        })
                      }
                    >
                      <PackageCheck className="h-4 w-4" aria-hidden="true" />
                      Mark Delivered
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="completed-deliveries-heading">
        <h2
          id="completed-deliveries-heading"
          className="font-heading text-lg font-semibold text-navy"
        >
          Recently Completed Deliveries ({deliveredItems.length})
        </h2>
        {deliveredQuery.isLoading ? (
          <LoadingSkeleton variant="list" count={2} label="Loading completed deliveries..." />
        ) : deliveredItems.length === 0 ? (
          <p className="text-sm text-muted-foreground">No completed deliveries recorded yet.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {deliveredItems.map((item) => (
              <Card key={item.id} className="bg-card/80">
                <CardContent className="flex items-center justify-between gap-3 py-4">
                  <div>
                    <p className="font-medium text-navy">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.neighborhood}</p>
                  </div>
                  <StatusBadge status="delivered" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
