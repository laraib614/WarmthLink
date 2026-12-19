import { useState } from "react";
import {
  ArrowRight,
  ClipboardList,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/warmthlink";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { UrgencyBadge } from "@/components/shared/UrgencyBadge";

interface RoleGuide {
  role: UserRole;
  label: string;
  icon: typeof ClipboardList;
  summary: string;
  steps: string[];
  accessNote: string;
}

const ROLE_GUIDES: RoleGuide[] = [
  {
    role: "requester",
    label: "People Asking for Help",
    icon: ClipboardList,
    summary: "Neighbors and families asking for winter clothing, groceries, heating, or basic supplies.",
    steps: [
      "Share what you need in plain words—you can optionally use our quick-fill helper to organize your list faster.",
      "Pick your general neighborhood on the map so donors can find nearby needs without seeing your home address.",
      "Enter your exact delivery address privately so only your assigned volunteer knows where to deliver.",
      "Follow your request step by step from Pending to Verified, Assigned, and Delivered.",
    ],
    accessNote: "Only you, local coordinators, and your assigned volunteer can view your delivery address.",
  },
  {
    role: "donor",
    label: "Community Donors",
    icon: HeartHandshake,
    summary: "Neighbors and local supporters offering warm blankets, coats, food, or essential items.",
    steps: [
      "Browse open requests by category, status, or neighborhood—or explore the general area map.",
      "Review the requested items while keeping recipient home addresses completely private.",
      "Offer matching items with a convenient drop-off or pickup time window.",
      "Coordinate handoff smoothly with local volunteers to deliver warmth safely.",
    ],
    accessNote: "Donors see public needs and general neighborhood areas only.",
  },
  {
    role: "volunteer",
    label: "Volunteer Drivers",
    icon: Truck,
    summary: "Trusted local helpers delivering verified items right to a neighbor's door.",
    steps: [
      "Receive a delivery assignment once a coordinator verifies the request and supplies are ready.",
      "Open your personal delivery queue and click to reveal the exact address for that assigned trip.",
      "Drop off the items respectfully following any private notes provided by the household.",
      "Mark the delivery complete so coordinators and neighbors know the items arrived safely.",
    ],
    accessNote: "Volunteers can view exact delivery addresses strictly for trips assigned to them.",
  },
  {
    role: "admin",
    label: "Local Coordinators",
    icon: ShieldCheck,
    summary: "Community and NGO coordinators reviewing needs, verifying safety, and organizing deliveries.",
    steps: [
      "Review new requests in the Coordinator Desk and verify details before opening them to donors.",
      "Use priority suggestions as helpful context—while making every approval decision yourself.",
      "Assign vetted volunteer drivers and track deliveries from start to finish.",
      "View real community totals to understand which supplies are most needed right now.",
    ],
    accessNote: "Coordinators oversee verification, volunteer assignment, and neighborhood outreach.",
  },
];

const LIFECYCLE = [
  {
    status: "pending" as const,
    title: "1. Request Shared",
    description:
      "A neighbor shares the items they need and their general neighborhood, with exact delivery details kept private.",
  },
  {
    status: "verified" as const,
    title: "2. Coordinator Review",
    description:
      "A local coordinator reviews and confirms the need so donors can pledge matching supplies with confidence.",
  },
  {
    status: "assigned" as const,
    title: "3. Volunteer Assigned",
    description:
      "A verified volunteer driver is matched to the trip and receives the private delivery details.",
  },
  {
    status: "delivered" as const,
    title: "4. Delivered Safely",
    description:
      "Supplies reach the household safely and the request is marked Delivered.",
  },
];

export function HowItWorksPage() {
  const [activeRole, setActiveRole] = useState<UserRole>("requester");
  const currentGuide = ROLE_GUIDES.find((g) => g.role === activeRole) ?? ROLE_GUIDES[0];
  const ActiveIcon = currentGuide.icon;

  return (
    <div className="bg-background">
      {/* Warm Header Band */}
      <section className="border-b border-border bg-peach/45">
        <div className="mx-auto max-w-6xl space-y-3 px-4 py-10 sm:px-6 lg:px-8">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-navy sm:text-4xl">
            How WarmthLink Works
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-slate sm:text-lg">
            WarmthLink makes it simple, respectful, and safe for neighbors to ask for help, donate
            supplies, and deliver essentials together.
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        {/* Request Lifecycle */}
        <section className="space-y-5">
          <div className="space-y-1">
            <h2 className="font-heading text-2xl font-bold text-navy">
              Four Simple Steps From Need to Delivery
            </h2>
            <p className="text-sm text-slate">
              Every request moves transparently through four clear stages.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LIFECYCLE.map((stage) => (
              <Card key={stage.status} className="border-border bg-card">
                <CardHeader className="space-y-3 pb-3">
                  <StatusBadge status={stage.status} className="self-start" />
                  <CardTitle className="text-base text-navy">{stage.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-slate">{stage.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Role Selector */}
        <section id="roles" className="scroll-mt-8 space-y-5">
          <div className="space-y-1">
            <h2 className="font-heading text-2xl font-bold text-navy">
              Built for Everyone in Your Community
            </h2>
            <p className="text-sm text-slate">
              Choose a role below to see how WarmthLink helps you do your part.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="WarmthLink community roles"
            className="flex flex-wrap gap-2"
          >
            {ROLE_GUIDES.map((guide) => {
              const Icon = guide.icon;
              const isSelected = guide.role === activeRole;
              return (
                <button
                  key={guide.role}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveRole(guide.role)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                    isSelected
                      ? "border-coral bg-coral text-white shadow-xs"
                      : "border-border bg-card text-navy hover:bg-peach"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{guide.label}</span>
                </button>
              );
            })}
          </div>

          <Card className="border-border bg-card" role="tabpanel">
            <CardHeader className="space-y-2 border-b border-border/70 bg-cream/50">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-peach text-coral">
                  <ActiveIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle className="text-xl text-navy">{currentGuide.label}</CardTitle>
                  <CardDescription>{currentGuide.summary}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 pt-6">
              <ol className="space-y-3">
                {currentGuide.steps.map((step, idx) => (
                  <li key={idx} className="flex gap-3 text-sm leading-relaxed text-navy">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mist font-heading text-xs font-bold text-navy">
                      {idx + 1}
                    </span>
                    <span className="pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>

              <div className="rounded-lg border border-border bg-mist/60 px-4 py-3 text-xs leading-relaxed text-navy">
                <strong className="font-semibold">Privacy guarantee: </strong>
                {currentGuide.accessNote}
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Human Oversight Note */}
        <section className="rounded-lg border border-amber/40 bg-peach/45 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-navy">
                <Sparkles className="h-4 w-4 text-warning" aria-hidden="true" />
                <span>Human-Led Review</span>
              </div>
              <h2 className="font-heading text-xl font-bold text-navy">
                Helpful suggestions—real people always decide
              </h2>
              <p className="text-sm leading-relaxed text-slate">
                WarmthLink offers optional writing and priority suggestions to help organize
                requests faster. No automated tool ever approves, rejects, or prioritizes a neighbor
                without a coordinator&apos;s review.
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-start gap-2 rounded-lg border border-border bg-card p-3.5 md:items-end">
              <span className="text-[11px] font-medium uppercase tracking-wide text-slate">
                Example Priority Tag
              </span>
              <UrgencyBadge urgency="high" />
            </div>
          </div>
        </section>

        {/* Bottom CTAs */}
        <section className="flex flex-wrap items-center gap-3 pb-4">
          <Button asChild size="lg">
            <Link to="/browse">
              <span>Browse Community Needs</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/privacy">Read Privacy &amp; Safety</Link>
          </Button>
        </section>
      </div>
    </div>
  );
}

export default HowItWorksPage;
