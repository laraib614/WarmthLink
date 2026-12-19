import { Link } from "react-router-dom";
import {
  ArrowRight,
  ClipboardCheck,
  HandHeart,
  HeartHandshake,
  HelpCircle,
  Lock,
  MapPin,
  Map as MapIcon,
  Truck,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { useRequests } from "@/hooks/useRequests";
import { useStats } from "@/hooks/useStats";
import type { UserRole } from "@/types/warmthlink";

interface QuickAction {
  title: string;
  description: string;
  to: string;
  cta: string;
  icon: typeof HandHeart;
  primary?: boolean;
}

const ROLE_META: Record<
  UserRole,
  { label: string; subtitle: string; actions: QuickAction[] }
> = {
  requester: {
    label: "Community Member",
    subtitle: "Ask for essential supplies safely while keeping your home address private.",
    actions: [
      {
        title: "Ask for Help",
        description: "Share what your household needs—clothing, food, heating, or basic supplies.",
        to: "/requests/new",
        cta: "Start a Request",
        icon: HandHeart,
        primary: true,
      },
      {
        title: "Browse Community Needs",
        description: "See active requests and updates across nearby neighborhoods.",
        to: "/browse",
        cta: "Browse Needs",
        icon: HeartHandshake,
      },
      {
        title: "How Privacy Works",
        description: "Learn how your home address stays hidden until a volunteer is assigned.",
        to: "/privacy",
        cta: "Privacy Guide",
        icon: Lock,
      },
    ],
  },
  donor: {
    label: "Community Donor",
    subtitle: "Discover verified neighborhood needs and offer matching items directly.",
    actions: [
      {
        title: "Browse Needs & Pledge",
        description: "Filter open requests by category or neighborhood and offer items you can share.",
        to: "/browse",
        cta: "Find a Need",
        icon: HeartHandshake,
        primary: true,
      },
      {
        title: "Neighborhood Map",
        description: "View general areas where neighbors need support right now.",
        to: "/map",
        cta: "Open Area Map",
        icon: MapIcon,
      },
      {
        title: "How Giving Works",
        description: "See how coordinators connect pledged items with safe volunteer drop-offs.",
        to: "/how-it-works",
        cta: "Read Guide",
        icon: HelpCircle,
      },
    ],
  },
  volunteer: {
    label: "Volunteer Driver",
    subtitle: "View deliveries assigned to you, check private drop-off details, and confirm completion.",
    actions: [
      {
        title: "Open My Deliveries",
        description: "See active trips assigned to your account and reveal exact delivery addresses.",
        to: "/volunteer",
        cta: "Go to Deliveries",
        icon: Truck,
        primary: true,
      },
      {
        title: "Neighborhood Map",
        description: "Preview approximate delivery zones across the community.",
        to: "/map",
        cta: "Open Area Map",
        icon: MapIcon,
      },
      {
        title: "Browse All Needs",
        description: "Review verified community requests and upcoming support.",
        to: "/browse",
        cta: "Browse Needs",
        icon: HeartHandshake,
      },
    ],
  },
  admin: {
    label: "Community Coordinator",
    subtitle: "Review incoming requests, verify community needs, and assign trusted volunteers.",
    actions: [
      {
        title: "Open Coordinator Desk",
        description: "Verify pending requests, check priority suggestions, and assign volunteers.",
        to: "/admin",
        cta: "Open Review Queue",
        icon: ClipboardCheck,
        primary: true,
      },
      {
        title: "Submit Request for a Neighbor",
        description: "Enter an aid request on behalf of someone calling or visiting your center.",
        to: "/requests/new",
        cta: "New Request",
        icon: HandHeart,
      },
      {
        title: "Check Delivery Progress",
        description: "Monitor active volunteer drop-offs and completed deliveries.",
        to: "/volunteer",
        cta: "Delivery Queue",
        icon: Truck,
      },
    ],
  },
};

export function DashboardPage() {
  const { user } = useAuth();
  const statsQuery = useStats();
  const requestsQuery = useRequests();

  const role: UserRole = user?.primaryRole ?? "requester";
  const meta = ROLE_META[role];
  const stats = statsQuery.data;
  const recentRequests = (requestsQuery.data?.items ?? []).slice(0, 3);

  function countStatus(status: string): number {
    return stats?.byStatus.find((entry) => entry.status === status)?.count ?? 0;
  }

  return (
    <div className="bg-background">
      {/* Distinct Deep Navy Workspace Banner */}
      <section className="border-b border-navy/20 bg-navy text-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <Badge className="border-amber/40 bg-amber/20 text-amber">{meta.label}</Badge>
              <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
                Welcome back, {user?.name ?? "Neighbor"}
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-white/80">{meta.subtitle}</p>
            </div>
            <Button asChild size="lg">
              <Link to={meta.actions[0].to}>
                <span>{meta.actions[0].cta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Tailored Next-Step Action Cards */}
        <section aria-labelledby="workspace-actions-heading" className="space-y-4">
          <div>
            <h2
              id="workspace-actions-heading"
              className="font-heading text-lg font-bold text-navy"
            >
              What would you like to do?
            </h2>
            <p className="text-sm text-muted-foreground">
              Quick shortcuts tailored to your workspace.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {meta.actions.map((action) => {
              const Icon = action.icon;
              return (
                <Card
                  key={action.title}
                  className={
                    action.primary
                      ? "flex flex-col justify-between border-coral/40 bg-peach/35 shadow-xs"
                      : "flex flex-col justify-between bg-card"
                  }
                >
                  <CardHeader className="space-y-3">
                    <div
                      className={
                        action.primary
                          ? "flex h-10 w-10 items-center justify-center rounded-lg bg-coral text-white"
                          : "flex h-10 w-10 items-center justify-center rounded-lg bg-mist text-navy"
                      }
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-lg text-navy">{action.title}</CardTitle>
                    <CardDescription className="leading-relaxed">
                      {action.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button
                      asChild
                      variant={action.primary ? "default" : "outline"}
                      className="w-full justify-between"
                    >
                      <Link to={action.to}>
                        <span>{action.cta}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Live Community Overview Row */}
        <section aria-labelledby="community-snapshot-heading" className="space-y-4">
          <h2
            id="community-snapshot-heading"
            className="font-heading text-lg font-bold text-navy"
          >
            Community Activity Right Now
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                    <CardTitle className="text-2xl text-navy">
                      {stats?.totalRequests ?? 0}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Awaiting Review</CardDescription>
                    <CardTitle className="text-2xl text-warning">
                      {countStatus("pending")}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Verified &amp; Active</CardDescription>
                    <CardTitle className="text-2xl text-primary">
                      {countStatus("verified") + countStatus("assigned")}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Delivered</CardDescription>
                    <CardTitle className="text-2xl text-success">
                      {countStatus("delivered")}
                    </CardTitle>
                  </CardHeader>
                </Card>
              </>
            )}
          </div>
        </section>

        {/* Latest Community Requests */}
        <section aria-labelledby="recent-needs-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="recent-needs-heading" className="font-heading text-lg font-bold text-navy">
                Latest Community Requests
              </h2>
              <p className="text-sm text-muted-foreground">
                Open any item to see details or coordinate help.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/browse">
                <span>View all requests</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          {requestsQuery.isLoading ? (
            <div className="grid gap-4 md:grid-cols-3">
              <Skeleton className="h-36 w-full" />
              <Skeleton className="h-36 w-full" />
              <Skeleton className="h-36 w-full" />
            </div>
          ) : recentRequests.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                No requests have been submitted yet.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {recentRequests.map((req) => (
                <Card
                  key={req.id}
                  className="flex flex-col justify-between transition-colors hover:border-coral/50"
                >
                  <CardHeader className="space-y-2 pb-3">
                    <StatusBadge status={req.status} className="self-start" />
                    <CardTitle className="text-base leading-snug text-navy">{req.title}</CardTitle>
                    <CardDescription className="flex items-center gap-1 text-xs">
                      <MapPin className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                      <span>{req.neighborhood}</span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Button asChild variant="outline" size="sm" className="w-full">
                      <Link to={`/requests/${req.id}`}>Open Request</Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
