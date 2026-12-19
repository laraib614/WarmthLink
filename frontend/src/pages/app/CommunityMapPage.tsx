import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, MapPin, PlusCircle } from "lucide-react";
import { PrivacyAreaMap } from "@/components/map/PrivacyAreaMap";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
            Community Aid Map & Active Needs
          </h1>
          <p className="text-sm text-muted-foreground">
            Explore verified community needs across approximate neighborhood zones and offer
            support safely.
          </p>
        </div>
        <Button asChild>
          <Link to="/requests/new">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Submit Aid Request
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
              <Card key={req.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge
                      variant={
                        req.status === "delivered"
                          ? "success"
                          : req.status === "pending"
                            ? "warning"
                            : "secondary"
                      }
                      className="capitalize"
                    >
                      {req.status}
                    </Badge>
                    <Badge variant={req.urgencyAdvisory === "high" ? "danger" : "outline"}>
                      AI Advisory: {req.urgencyAdvisory}
                    </Badge>
                  </div>
                  <CardTitle className="pt-1 text-base text-navy">{req.title}</CardTitle>
                  <CardDescription className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    {req.neighborhood} (approximate zone)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="line-clamp-2 text-sm text-muted-foreground">{req.description}</p>
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/requests/${req.id}`}>View Details</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
