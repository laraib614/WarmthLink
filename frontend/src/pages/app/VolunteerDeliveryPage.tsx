import { Link } from "react-router-dom";
import { ArrowRight, MapPin, PackageCheck, Truck } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorBanner } from "@/components/shared/ErrorBanner";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { UrgencyBadge } from "@/components/shared/UrgencyBadge";
import { Button } from "@/components/ui/button";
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
    <div className="bg-background">
      {/* Midnight Winter Blue Volunteer Header */}
      <section className="bg-navy text-white">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber">
                <Truck className="h-4 w-4" aria-hidden="true" />
                <span>Volunteer Delivery Workspace</span>
              </p>
              <h1 className="font-heading text-2xl font-bold sm:text-3xl">My Deliveries</h1>
              <p className="text-sm text-white/80">
                Hello {user?.name ?? "Volunteer"}. Open an active trip to reveal the delivery
                address and confirm drop-off when complete.
              </p>
            </div>
            <div className="flex items-center gap-6 border-t border-white/15 pt-3 text-sm sm:border-t-0 sm:pt-0">
              <div>
                <span className="font-heading text-2xl font-bold text-amber">
                  {assignedItems.length}
                </span>
                <span className="ml-1.5 text-xs text-white/80">active</span>
              </div>
              <div>
                <span className="font-heading text-2xl font-bold text-white">
                  {deliveredItems.length}
                </span>
                <span className="ml-1.5 text-xs text-white/80">completed</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6">
        {assignedQuery.isError && (
          <ErrorBanner
            title="Could not load your deliveries"
            message={
              assignedQuery.error instanceof Error
                ? assignedQuery.error.message
                : "Please try again in a moment."
            }
            onRetry={() => void assignedQuery.refetch()}
          />
        )}

        <section className="space-y-4" aria-labelledby="active-deliveries-heading">
          <h2
            id="active-deliveries-heading"
            className="font-heading text-lg font-bold text-navy"
          >
            Active Deliveries ({assignedItems.length})
          </h2>

          {assignedQuery.isLoading ? (
            <LoadingSkeleton variant="grid" count={2} label="Loading assigned deliveries..." />
          ) : assignedItems.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="No active deliveries right now"
              description="When a local coordinator assigns a verified delivery to you, it will appear here."
            />
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
              {assignedItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 border-l-4 border-l-coral px-5 py-5 md:flex-row md:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-heading text-base font-bold text-navy">{item.title}</h3>
                      <UrgencyBadge urgency={item.urgencyAdvisory} />
                    </div>
                    <p className="text-xs text-slate">
                      <span className="inline-flex items-center gap-1 font-medium text-navy">
                        <MapPin className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                        {item.neighborhood}
                      </span>
                      {" · "}
                      {item.items.join(", ")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 shrink-0">
                    <Link
                      to={`/requests/${item.id}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-navy hover:text-coral"
                    >
                      <span>See Delivery Address</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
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
                      Confirm Delivered
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4" aria-labelledby="completed-deliveries-heading">
          <h2
            id="completed-deliveries-heading"
            className="font-heading text-lg font-bold text-navy"
          >
            Completed Deliveries ({deliveredItems.length})
          </h2>
          {deliveredQuery.isLoading ? (
            <LoadingSkeleton variant="list" count={2} label="Loading completed deliveries..." />
          ) : deliveredItems.length === 0 ? (
            <p className="text-sm text-slate">No completed deliveries recorded yet.</p>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border/80 bg-card px-5 shadow-xs">
              {deliveredItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-navy">{item.title}</p>
                    <p className="text-xs text-slate">{item.neighborhood}</p>
                  </div>
                  <StatusBadge status="delivered" />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
