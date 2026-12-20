import { useState } from "react";
import {
  ExternalLink,
  HeartHandshake,
  LayoutGrid,
  Map as MapIcon,
  SearchX,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useRequests } from "@/hooks/useRequests";
import { useCreatePledge } from "@/hooks/useCreatePledge";
import type { PublicAidRequest, RequestFiltersState } from "@/types/warmthlink";
import { PledgeFormModal } from "@/components/forms/PledgeFormModal";
import { PrivacyAreaMap } from "@/components/map/PrivacyAreaMap";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorBanner } from "@/components/shared/ErrorBanner";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { RequestCard } from "@/components/shared/RequestCard";
import { RequestDetailModal } from "@/components/shared/RequestDetailModal";
import { RequestFilters, countActiveFilters } from "@/components/shared/RequestFilters";

const DEFAULT_FILTERS: RequestFiltersState = {
  search: "",
  category: "all",
  status: "all",
  urgency: "all",
};

type ViewMode = "grid" | "map";

export function BrowseRequestsPage() {
  const navigate = useNavigate();
  const { isAuthenticated, hasRole } = useAuth();
  const [filters, setFilters] = useState<RequestFiltersState>(DEFAULT_FILTERS);
  const [selectedRequest, setSelectedRequest] = useState<PublicAidRequest | null>(null);
  const [pledgeTarget, setPledgeTarget] = useState<PublicAidRequest | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const canPledge = hasRole(["donor"]);
  const showOfferAction = !isAuthenticated || canPledge;

  const { data, isLoading, isError, error, refetch } = useRequests(filters);
  const createPledge = useCreatePledge();

  const requests = data?.items ?? [];
  const hasActiveFilters = countActiveFilters(filters) > 0;

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleOpenPledge = (request: PublicAidRequest) => {
    setSelectedRequest(null);
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/requests/${request.id}` } });
      return;
    }
    if (!canPledge) return;
    setPledgeTarget(request);
  };

  return (
    <div className="bg-background">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1.5">
            <h1 className="font-heading text-3xl font-bold tracking-tight text-navy">
              Community Needs
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate sm:text-base">
              Browse open requests near you and offer items directly.
            </p>
          </div>

          <div
            className="flex items-center gap-5 border-b border-border self-start md:self-auto"
            role="tablist"
            aria-label="View mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "grid"}
              onClick={() => setViewMode("grid")}
              className={`inline-flex cursor-pointer items-center gap-1.5 border-b-2 pb-2 text-sm font-semibold transition-colors ${
                viewMode === "grid"
                  ? "border-coral text-navy"
                  : "border-transparent text-slate hover:text-navy"
              }`}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "map"}
              onClick={() => setViewMode("map")}
              className={`inline-flex cursor-pointer items-center gap-1.5 border-b-2 pb-2 text-sm font-semibold transition-colors ${
                viewMode === "map"
                  ? "border-coral text-navy"
                  : "border-transparent text-slate hover:text-navy"
              }`}
            >
              <MapIcon className="h-4 w-4" aria-hidden="true" />
              <span>Map</span>
            </button>
          </div>
        </div>

        <RequestFilters
          filters={filters}
          onChange={setFilters}
          onReset={handleResetFilters}
          resultCount={isLoading || isError ? undefined : requests.length}
        />

        {isLoading ? (
          <LoadingSkeleton
            variant="grid"
            count={6}
            label="Loading community aid requests..."
          />
        ) : isError ? (
          <ErrorBanner
            title="Could not load aid requests"
            message={
              error instanceof Error
                ? error.message
                : "An unexpected error occurred while fetching community requests."
            }
            onRetry={() => void refetch()}
          />
        ) : requests.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={hasActiveFilters ? "No matching requests found" : "No requests posted yet"}
            description={
              hasActiveFilters
                ? "Try clearing your search term or adjusting the filters above."
                : "When neighbours submit requests, they will appear here for community support."
            }
            actionLabel={hasActiveFilters ? "Reset filters" : undefined}
            onAction={hasActiveFilters ? handleResetFilters : undefined}
          />
        ) : viewMode === "map" ? (
          <PrivacyAreaMap
            requests={requests}
            heightClassName="h-[460px]"
            onSelectRequest={(requestId) => navigate(`/requests/${requestId}`)}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {requests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                onSelect={(item) => setSelectedRequest(item)}
                actionSlot={
                  showOfferAction && request.status !== "delivered" ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleOpenPledge(request)}
                    >
                      <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Offer Help</span>
                    </Button>
                  ) : undefined
                }
              />
            ))}
          </div>
        )}
      </div>

      <RequestDetailModal
        request={selectedRequest}
        open={selectedRequest !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedRequest(null);
        }}
        onPledgeClick={showOfferAction ? handleOpenPledge : undefined}
        actionSlot={
          selectedRequest ? (
            <Button asChild variant="secondary">
              <Link to={`/requests/${selectedRequest.id}`}>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>Full page</span>
              </Link>
            </Button>
          ) : undefined
        }
      />

      <PledgeFormModal
        request={pledgeTarget}
        open={pledgeTarget !== null}
        onOpenChange={(open) => {
          if (!open) setPledgeTarget(null);
        }}
        isSubmitting={createPledge.isPending}
        onSubmit={async (values) => {
          await createPledge.mutateAsync(values);
        }}
      />
    </div>
  );
}

export default BrowseRequestsPage;
