import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, MapPin, PlusCircle } from "lucide-react";
import { PrivacyAreaMap } from "@/components/map/PrivacyAreaMap";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { UrgencyBadge } from "@/components/shared/UrgencyBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useRequests } from "@/hooks/useRequests";

/**
 * Interactive map overview page owned by Member 2.
 * Displays privacy-safe approximate zones and links into request detail views.
 * When Member 3 merges BrowseRequestsPage.tsx, this map integrates directly alongside their filterable grid.
 */
export function CommunityMapPage() {
  const navigate = useNavigate();
  const { data, isLoading, isError, error } = useRequests();
  const requests = data?.items ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold text-navy sm:text-3xl">
            Neighbourhood Aid Map
          </h1>
          <p className="text-sm text-muted-foreground">
            Explore general neighbourhoods where neighbours need support. Tap any shaded area to see
            how you can help.
          </p>
        </div>
        <Button asChild>
          <Link to="/requests/new">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Ask for Help
          </Link>
        </Button>
      </div>

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>
            {error instanceof Error ? error.message : "Could not load community requests."}
          </AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <Skeleton className="h-[360px] w-full" />
      ) : (
        <PrivacyAreaMap
          requests={requests}
          onSelectRequest={(requestId) => navigate(`/requests/${requestId}`)}
        />
      )}

      <section className="space-y-3" aria-labelledby="active-needs-heading">
        <h2 id="active-needs-heading" className="font-heading text-lg font-semibold text-navy">
          Active Community Requests ({requests.length})
        </h2>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-36 w-full" />
          </div>
        ) : requests.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No community aid requests are currently listed.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {requests.map((req) => (
              <Card
                key={req.id}
                className="flex flex-col justify-between transition-all hover:border-coral/45 hover:shadow-md"
              >
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge status={req.status} />
                    <UrgencyBadge urgency={req.urgencyAdvisory} />
                  </div>
                  <CardTitle className="pt-1 text-base text-navy">{req.title}</CardTitle>
                  <CardDescription className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    {req.neighborhood} (approximate zone)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="line-clamp-2 text-sm text-muted-foreground">{req.description}</p>
                  <Link
                    to={`/requests/${req.id}`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-navy transition-colors hover:text-coral"
                  >
                    <span>View details</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
