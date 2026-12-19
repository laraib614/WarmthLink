import { useState } from "react";
import { ExternalLink, HeartHandshake, Lock, Map as MapIcon, SearchX, Sparkles } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useRequests } from "@/hooks/useRequests";
import { useCreatePledge } from "@/hooks/useCreatePledge";
import type { PublicAidRequest, RequestFiltersState } from "@/types/warmthlink";
import { PledgeFormModal } from "@/components/forms/PledgeFormModal";
import { PrivacyAreaMap } from "@/components/map/PrivacyAreaMap";
import { CategorySummaryChart } from "@/components/shared/CategorySummaryChart";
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

export function BrowseRequestsPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<RequestFiltersState>(DEFAULT_FILTERS);
  const [selectedRequest, setSelectedRequest] = useState<PublicAidRequest | null>(null);
  const [pledgeTarget, setPledgeTarget] = useState<PublicAidRequest | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [showMap, setShowMap] = useState(false);

  const { data, isLoading, isError, error, refetch } = useRequests(filters);
  const createPledge = useCreatePledge();

  const requests = data?.items ?? [];
  const hasActiveFilters = countActiveFilters(filters) > 0;

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleOpenPledge = (request: PublicAidRequest) => {
    setSelectedRequest(null);
    setPledgeTarget(request);
  };

  return (
    <div className="bg-background">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <h1 className="font-heading text-3xl font-bold tracking-tight text-navy">
              Browse Aid Requests
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate sm:text-base">
              Discover verified and incoming community needs near approximate neighborhood areas.
              Pledge items directly and help local volunteers deliver warmth safely.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-xs text-slate">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1">
                <Lock className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                <span>Approximate areas only</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1">
                <Sparkles className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                <span>Urgency tags are AI Advisory</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 self-start md:self-auto">
            <Button
              type="button"
              variant={showMap ? "secondary" : "outline"}
              onClick={() => setShowMap((prev) => !prev)}
            >
              <MapIcon className="h-4 w-4" aria-hidden="true" />
              {showMap ? "Hide area map" : "Show area map"}
            </Button>
            <Button
              type="button"
              variant={showSummary ? "secondary" : "outline"}
              onClick={() => setShowSummary((prev) => !prev)}
            >
              {showSummary ? "Hide category chart" : "Show category chart"}
            </Button>
          </div>
        </div>

        {showMap && !isLoading && !isError && (
          <PrivacyAreaMap
            requests={requests}
            onSelectRequest={(requestId) => navigate(`/requests/${requestId}`)}
          />
        )}

        {showSummary && <CategorySummaryChart />}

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
                : "An unexpected error occurred while fetching public aid requests."
            }
            onRetry={() => void refetch()}
          />
        ) : requests.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={hasActiveFilters ? "No matching requests found" : "No aid requests posted yet"}
            description={
              hasActiveFilters
                ? "Try clearing your search term or widening the category, status, or urgency filters."
                : "When community members submit requests, they will appear here for review and support."
            }
            actionLabel={hasActiveFilters ? "Reset filters" : undefined}
            onAction={hasActiveFilters ? handleResetFilters : undefined}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {requests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                onSelect={(item) => setSelectedRequest(item)}
                actionSlot={
                  request.status !== "delivered" ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleOpenPledge(request)}
                    >
                      <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pledge</span>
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
        onPledgeClick={handleOpenPledge}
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
