import { useState } from "react";
import {
  ArrowRight,
  ExternalLink,
  HandHeart,
  HeartHandshake,
  Map as MapIcon,
  Truck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { PledgeFormModal } from "@/components/forms/PledgeFormModal";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { RequestCard } from "@/components/shared/RequestCard";
import { RequestDetailModal } from "@/components/shared/RequestDetailModal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCreatePledge } from "@/hooks/useCreatePledge";
import { useRequests } from "@/hooks/useRequests";
import { useStats } from "@/hooks/useStats";
import type { PublicAidRequest } from "@/types/warmthlink";

export interface LandingPageProps {
  requestAidPath?: string;
}

const WAYS_TO_HELP = [
  {
    icon: HandHeart,
    iconBg: "bg-peach text-coral",
    title: "Ask for Winter Essentials",
    description:
      "Need warm coats, blankets, groceries, or temporary heating? Share what would help most—your street address stays private.",
    cta: "Ask for Help",
    to: "/requests/new",
  },
  {
    icon: HeartHandshake,
    iconBg: "bg-amber/20 text-warning",
    title: "Donate Specific Items",
    description:
      "See the exact items families in nearby neighborhoods are asking for right now and pledge what you can contribute.",
    cta: "Browse Open Needs",
    to: "/browse",
  },
  {
    icon: Truck,
    iconBg: "bg-mist text-navy",
    title: "Deliver With Care",
    description:
      "Local coordinators match donated items with verified volunteer drivers who bring essentials safely to a neighbor's door.",
    cta: "See How It Works",
    to: "/how-it-works",
  },
];

const SIMPLE_STORY = [
  {
    number: "01",
    title: "A neighbor shares what they need",
    description:
      "Families or outreach hubs list the winter coats, food, or heating items they need and select their general neighborhood.",
  },
  {
    number: "02",
    title: "Local coordinators review & match",
    description:
      "Real coordinators check every request so donors can pledge matching supplies with complete confidence.",
  },
  {
    number: "03",
    title: "A verified volunteer delivers safely",
    description:
      "Once matched, an assigned volunteer receives the private delivery details and brings the items straight to the door.",
  },
];

export function LandingPage({ requestAidPath = "/requests/new" }: LandingPageProps) {
  const requestsQuery = useRequests();
  const statsQuery = useStats();
  const createPledge = useCreatePledge();

  const [selectedRequest, setSelectedRequest] = useState<PublicAidRequest | null>(null);
  const [pledgeTarget, setPledgeTarget] = useState<PublicAidRequest | null>(null);

  const openRequests = (requestsQuery.data?.items ?? [])
    .filter((item) => item.status !== "delivered")
    .slice(0, 3);

  const totalRequests = statsQuery.data?.totalRequests ?? 0;
  const deliveredCount =
    statsQuery.data?.byStatus.find((s) => s.status === "delivered")?.count ?? 0;

  function handleOpenPledge(request: PublicAidRequest) {
    setSelectedRequest(null);
    setPledgeTarget(request);
  }

  return (
    <div className="bg-background">
      {/* Editorial Hero Section */}
      <section className="border-b border-border bg-gradient-to-b from-peach/65 via-cream to-cream">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          <div className="space-y-6 lg:col-span-6">
            <h1 className="font-heading text-4xl font-bold leading-[1.12] tracking-tight text-navy sm:text-5xl">
              Share warmth with a neighbor this winter.
            </h1>

            <p className="max-w-lg text-base leading-relaxed text-slate sm:text-lg">
              WarmthLink connects families needing warm coats, blankets, groceries, or heating help
              with caring neighbors and verified local volunteers.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild size="lg">
                <Link to="/browse">
                  <span>Help a Neighbor</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-navy/25 bg-card text-navy hover:bg-peach"
              >
                <Link to={requestAidPath}>Ask for Help</Link>
              </Button>
            </div>

            {totalRequests > 0 && (
              <div className="flex flex-wrap items-center gap-6 border-t border-border/80 pt-5 text-sm">
                <div>
                  <span className="font-heading text-xl font-bold text-navy">{totalRequests}</span>
                  <span className="ml-1.5 text-slate">community requests</span>
                </div>
                <div>
                  <span className="font-heading text-xl font-bold text-success">
                    {deliveredCount}
                  </span>
                  <span className="ml-1.5 text-slate">delivered safely</span>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-md">
              <img
                src="/hero-warmth.jpg"
                alt="Neighbors packing folded winter blankets, coats, and fresh groceries into a woven basket on a sunny porch"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Active Neighbor Needs (Direct Action on Homepage) */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Neighbors who need help right now
            </h2>
            <p className="text-sm text-slate sm:text-base">
              Pick a request in your neighborhood and offer an item you can share.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/map">
                <MapIcon className="h-4 w-4" aria-hidden="true" />
                <span>Explore Map</span>
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to="/browse">
                <span>View all needs</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        {requestsQuery.isLoading ? (
          <LoadingSkeleton variant="grid" count={3} label="Loading featured community needs..." />
        ) : openRequests.length === 0 ? (
          <Card className="border-border bg-card">
            <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
              <p className="text-sm text-slate">
                All current requests have been fulfilled. Check back soon or submit a new request.
              </p>
              <Button asChild>
                <Link to={requestAidPath}>Submit a Request</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {openRequests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                onSelect={(item) => setSelectedRequest(item)}
                actionSlot={
                  <Button type="button" size="sm" onClick={() => handleOpenPledge(request)}>
                    <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Offer Help</span>
                  </Button>
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* Three Ways to Participate */}
      <section className="border-y border-border bg-card py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl space-y-2">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Three simple ways to be part of WarmthLink
            </h2>
            <p className="text-sm leading-relaxed text-slate sm:text-base">
              Whether you need winter essentials this week or have an extra coat to share, everyone
              has a place here.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {WAYS_TO_HELP.map((item) => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.title}
                  className="flex flex-col justify-between border-border bg-cream/40"
                >
                  <CardHeader className="space-y-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.iconBg}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-lg text-navy">{item.title}</CardTitle>
                    <CardDescription className="text-sm leading-relaxed text-slate">
                      {item.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Button asChild variant="outline" className="w-full justify-between bg-card">
                      <Link to={item.to}>
                        <span>{item.cta}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Simple 3-Step Story */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl space-y-2">
          <h2 className="font-heading text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            How your kindness reaches home
          </h2>
          <p className="text-sm text-slate sm:text-base">
            Clear, respectful coordination from first request to warm drop-off.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {SIMPLE_STORY.map((step) => (
            <div key={step.number} className="space-y-3">
              <span className="font-heading text-3xl font-bold text-coral/80">{step.number}</span>
              <h3 className="font-heading text-lg font-bold text-navy">{step.title}</h3>
              <p className="text-sm leading-relaxed text-slate">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Inviting Closing Call-to-Action */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-navy px-6 py-10 text-white sm:px-10 sm:py-12">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl space-y-2">
              <h2 className="font-heading text-2xl font-bold sm:text-3xl">
                A warm coat or grocery bag can change someone&apos;s week.
              </h2>
              <p className="text-sm leading-relaxed text-white/80 sm:text-base">
                Join neighbors helping neighbors with dignity, privacy, and local care.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Button asChild size="lg">
                <Link to="/browse">
                  <span>Help a Neighbor</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <Link to="/login">Sign In</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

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

export default LandingPage;
