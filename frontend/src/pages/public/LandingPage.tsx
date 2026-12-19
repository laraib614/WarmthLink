import {
  ArrowRight,
  CheckCircle2,
  HeartHandshake,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AppFooter } from "@/components/shared/AppFooter";
import { CategorySummaryChart } from "@/components/shared/CategorySummaryChart";
import { StatusBadge } from "@/components/shared/StatusBadge";

export interface LandingPageProps {
  requestAidPath?: string;
}

const HIGHLIGHTS = [
  {
    icon: Lock,
    title: "Location Privacy First",
    description:
      "Public listings and maps show only approximate neighborhood areas (~500m–1km). Exact addresses are never exposed publicly.",
  },
  {
    icon: Sparkles,
    title: "Advisory AI, Human Decisions",
    description:
      "AI helps organize incoming requests, suggest urgency labels, and translate notes — while human coordinators make every decision.",
  },
  {
    icon: Truck,
    title: "Verified Volunteer Delivery",
    description:
      "NGOs and admins verify requests and assign trusted volunteers, who alone unlock delivery details for their assigned task.",
  },
];

const QUICK_STEPS = [
  {
    step: "01",
    title: "Submit a structured need",
    description:
      "Requesters share needed items and a general neighborhood, with optional AI parsing to speed up intake.",
    status: "pending" as const,
  },
  {
    step: "02",
    title: "Verify & match support",
    description:
      "Coordinators review advisory urgency tags, verify details, and open requests for community pledges.",
    status: "verified" as const,
  },
  {
    step: "03",
    title: "Coordinate safe delivery",
    description:
      "An assigned volunteer receives exact delivery details privately and marks the request delivered once complete.",
    status: "delivered" as const,
  },
];

export function LandingPage({ requestAidPath }: LandingPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-peach/70 via-cream to-cream">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8">
            <div className="space-y-6 lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-amber/50 bg-card px-3.5 py-1 text-xs font-semibold text-navy shadow-xs">
                <HeartHandshake className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                <span>Privacy-First Community Aid Coordination</span>
              </span>

              <h1 className="font-heading text-4xl font-bold leading-tight tracking-tight text-navy sm:text-5xl">
                Deliver warmth to neighbors — safely, clearly, and together.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate sm:text-lg">
                WarmthLink connects people facing urgent winter, food, heating, shelter, or basic
                medical needs with donors, volunteers, and local coordinators — without exposing
                private home addresses.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild size="lg">
                  <Link to="/browse">
                    <span>Browse Open Requests</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>

                {requestAidPath ? (
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="border-navy/25 bg-card text-navy hover:bg-peach"
                  >
                    <Link to={requestAidPath}>Request Aid</Link>
                  </Button>
                ) : (
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="border-navy/25 bg-card text-navy hover:bg-peach"
                  >
                    <Link to="/how-it-works">How It Works</Link>
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
                  Human-verified requests
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-coral" aria-hidden="true" />
                  Approximate public zones (~500m–1km)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-warning" aria-hidden="true" />
                  Advisory AI only
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <Card className="border-border bg-card shadow-sm">
                <CardHeader className="border-b border-border/70 bg-navy text-white rounded-t-lg">
                  <CardTitle className="flex items-center gap-2 text-lg text-white">
                    <Users className="h-5 w-5 text-amber" aria-hidden="true" />
                    <span>From Request to Warm Delivery</span>
                  </CardTitle>
                  <CardDescription className="text-white/80">
                    Every step is designed to protect dignity and privacy.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 p-5">
                  {QUICK_STEPS.map((item) => (
                    <div
                      key={item.step}
                      className="flex gap-3.5 rounded-lg border border-border/80 bg-cream/60 p-3.5"
                    >
                      <span className="font-heading text-sm font-bold text-coral shrink-0">
                        {item.step}
                      </span>
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-heading text-sm font-semibold text-navy">
                            {item.title}
                          </h3>
                          <StatusBadge status={item.status} />
                        </div>
                        <p className="text-xs leading-relaxed text-slate">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Live Data Snapshot */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <h2 className="font-heading text-2xl font-bold tracking-tight text-navy sm:text-3xl">
                Current Community Needs
              </h2>
              <p className="text-sm text-slate sm:text-base">
                Real category counts aggregated directly from active WarmthLink records.
              </p>
            </div>
            <Button asChild variant="outline" className="self-start sm:self-auto">
              <Link to="/browse">
                <span>View all requests</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <CategorySummaryChart />
        </section>

        {/* Core Guardrails */}
        <section className="border-t border-border bg-mist/45">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="mb-8 max-w-2xl space-y-2">
              <h2 className="font-heading text-2xl font-bold tracking-tight text-navy sm:text-3xl">
                Built around trust, privacy, and accountability
              </h2>
              <p className="text-sm leading-relaxed text-slate sm:text-base">
                Coordinating aid requires more than a spreadsheet. WarmthLink puts clear guardrails
                around location data, role permissions, and AI assistance.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.title} className="border-border bg-card">
                    <CardHeader className="space-y-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-peach text-coral">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <CardTitle className="text-lg text-navy">{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-slate">{item.description}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild variant="secondary">
                <Link to="/privacy">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>Read Privacy & Safety Commitments</span>
                </Link>
              </Button>
              <Button asChild variant="ghost">
                <Link to="/how-it-works">
                  <span>Explore all 4 user roles</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}

export default LandingPage;
