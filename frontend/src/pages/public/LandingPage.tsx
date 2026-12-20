import { useState } from "react";
import {
  ArrowRight,
  ExternalLink,
  HandHeart,
  HeartHandshake,
  Map as MapIcon,
  Truck,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { PledgeFormModal } from "@/components/forms/PledgeFormModal";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { RequestCard } from "@/components/shared/RequestCard";
import { RequestDetailModal } from "@/components/shared/RequestDetailModal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { useCreatePledge } from "@/hooks/useCreatePledge";
import { useRequests } from "@/hooks/useRequests";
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
      "See the exact items families in nearby neighbourhoods are asking for right now and pledge what you can contribute.",
    cta: "Browse Open Needs",
    to: "/browse",
  },
  {
    icon: Truck,
    iconBg: "bg-mist text-navy",
    title: "Deliver With Care",
    description:
      "Local coordinators match donated items with verified volunteer drivers who bring essentials safely to a neighbour's door.",
    cta: "See How It Works",
    to: "/how-it-works",
  },
];

const SIMPLE_STORY = [
  {
    number: "01",
    title: "A neighbour shares what they need",
    description:
      "Families or outreach hubs list the winter coats, food, or heating items they need and select their general neighbourhood.",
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
  const navigate = useNavigate();
  const { isAuthenticated, hasRole } = useAuth();
  const requestsQuery = useRequests();
  const createPledge = useCreatePledge();

  const [selectedRequest, setSelectedRequest] = useState<PublicAidRequest | null>(null);
  const [pledgeTarget, setPledgeTarget] = useState<PublicAidRequest | null>(null);

  const canPledge = hasRole(["donor"]);
  const showOfferAction = !isAuthenticated || canPledge;

  const openRequests = (requestsQuery.data?.items ?? [])
    .filter((item) => item.status !== "delivered")
    .slice(0, 3);

  function handleOpenPledge(request: PublicAidRequest) {
    setSelectedRequest(null);
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/requests/${request.id}` } });
      return;
    }
    if (!canPledge) return;
    setPledgeTarget(request);
  }

  return (
    <div className="bg-background">
      {/* Editorial Hero Section */}
      <section className="border-b border-border bg-gradient-to-b from-peach/65 via-cream to-cream">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          <div className="space-y-6 lg:col-span-6">
            <h1 className="font-heading text-4xl font-bold leading-[1.12] tracking-tight text-navy sm:text-5xl">
              Share warmth with a neighbour this winter.
            </h1>

            <p className="max-w-lg text-base leading-relaxed text-slate sm:text-lg">
              WarmthLink connects families needing warm coats, blankets, groceries, or heating help
              with caring neighbours and verified local volunteers.
            </p>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <Button asChild size="lg">
                <Link to="/browse">
                  <span>Help a Neighbour</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Link
                to={requestAidPath}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy underline-offset-4 transition-colors hover:text-coral hover:underline"
              >
                <span>Ask for Help</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-md">
              <img
                src="/hero-warmth.jpg"
                alt="Neighbours packing folded winter blankets, coats, and fresh groceries into a woven basket on a sunny porch"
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
              Neighbours who need help right now
            </h2>
            <p className="text-sm text-slate sm:text-base">
              Pick a request in your neighbourhood and offer an item you can share.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link
              to="/map"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy transition-colors hover:text-coral"
            >
              <MapIcon className="h-4 w-4" aria-hidden="true" />
              <span>Explore Map</span>
            </Link>
            <Link
              to="/browse"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-coral transition-colors hover:underline"
            >
              <span>View all needs</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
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
                  showOfferAction ? (
                    <Button type="button" size="sm" onClick={() => handleOpenPledge(request)}>
                      <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Offer Help</span>
                    </Button>
                  ) : undefined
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
                <Link
                  key={item.title}
                  to={item.to}
                  className="group flex flex-col justify-between gap-6 rounded-xl border border-border/70 bg-cream/65 p-6 transition-all hover:-translate-y-0.5 hover:border-coral/40 hover:bg-card hover:shadow-md"
                >
                  <div className="space-y-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.iconBg}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-heading text-lg font-bold text-navy group-hover:text-coral">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate">{item.description}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy group-hover:text-coral">
                    <span>{item.cta}</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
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

      {/* Inviting Closing Call-to-Action (Visually separated from the Midnight Blue Footer) */}
      <section className="border-t border-border bg-mist py-14 text-navy">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="max-w-xl space-y-2">
            <h2 className="font-heading text-2xl font-bold text-navy sm:text-3xl">
              A warm coat or grocery bag can change someone&apos;s week.
            </h2>
            <p className="text-sm leading-relaxed text-slate sm:text-base">
              Join neighbours helping neighbours with dignity, privacy, and local care.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 shrink-0">
            <Button asChild size="lg">
              <Link to="/browse">
                <span>Help a Neighbour</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Link
              to="/login"
              className="text-sm font-semibold text-navy underline-offset-4 transition-colors hover:text-coral hover:underline"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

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

export default LandingPage;
