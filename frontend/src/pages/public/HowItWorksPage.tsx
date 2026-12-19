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
import { AppFooter } from "@/components/shared/AppFooter";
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
    label: "Requester",
    icon: ClipboardList,
    summary: "Neighbors or families requesting essential winter, food, heating, or medical aid.",
    steps: [
      "Describe the needed items in plain language — optional AI assistance can help prefill structured fields for review.",
      "Choose a general neighborhood or approximate area on the map so public listings stay privacy-safe.",
      "Attach optional supporting documents directly to private storage if helpful for coordinators.",
      "Track the request lifecycle from Pending to Verified, Assigned, and Delivered.",
    ],
    accessNote: "Can create requests and view full details of their own submissions only.",
  },
  {
    role: "donor",
    label: "Donor",
    icon: HeartHandshake,
    summary: "Community members ready to contribute blankets, coats, groceries, or essential items.",
    steps: [
      "Browse open requests by category, status, neighborhood search, or advisory urgency.",
      "Inspect approximate location zones (~500m–1km) without viewing any exact home address.",
      "Submit a pledge with the items you can offer, a preferred drop-off window, and a coordination note.",
      "Follow coordinator instructions for safe, confirmed handoff.",
    ],
    accessNote: "Sees public request summaries and approximate neighborhood areas only.",
  },
  {
    role: "volunteer",
    label: "Volunteer",
    icon: Truck,
    summary: "Trusted local helpers delivering verified aid items directly to recipients.",
    steps: [
      "Receive a delivery assignment after an NGO or admin verifies the request.",
      "Unlock exact delivery details strictly for requests assigned to your volunteer account.",
      "Complete the drop-off respectfully and coordinate through approved notes.",
      "Update delivery progress so requesters and coordinators have an accurate record.",
    ],
    accessNote: "Exact address is authorized strictly when assignedVolunteerId matches your account.",
  },
  {
    role: "admin",
    label: "Admin / NGO",
    icon: ShieldCheck,
    summary: "Coordinators overseeing verification, safety checks, volunteer assignment, and totals.",
    steps: [
      "Review incoming requests and verify authenticity before opening them broadly.",
      "Consider AI-generated urgency indicators as advisory guidance — never as automated approval.",
      "Assign vetted volunteers and coordinate donor pledges to fulfill items efficiently.",
      "Monitor real category and status breakdowns aggregated from live platform data.",
    ],
    accessNote: "Manages verification, assignment workflows, and operational reporting.",
  },
];

const LIFECYCLE = [
  {
    status: "pending" as const,
    title: "1. Intake",
    description:
      "A requester submits items, description, and approximate neighborhood. Advisory AI can help structure the draft.",
  },
  {
    status: "verified" as const,
    title: "2. Verification",
    description:
      "A human coordinator reviews the details, confirms the request, and prepares it for donor pledges.",
  },
  {
    status: "assigned" as const,
    title: "3. Assignment",
    description:
      "An approved volunteer is assigned. Only that volunteer receives the private delivery details.",
  },
  {
    status: "delivered" as const,
    title: "4. Delivery",
    description:
      "Items reach the household safely and the status is updated to Delivered for community transparency.",
  },
];

export function HowItWorksPage() {
  const [activeRole, setActiveRole] = useState<UserRole>("requester");
  const currentGuide = ROLE_GUIDES.find((g) => g.role === activeRole) ?? ROLE_GUIDES[0];
  const ActiveIcon = currentGuide.icon;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        {/* Header */}
        <section className="max-w-3xl space-y-3">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-navy sm:text-4xl">
            How WarmthLink Works
          </h1>
          <p className="text-base leading-relaxed text-slate sm:text-lg">
            WarmthLink brings structure, privacy, and human oversight to local aid coordination —
            moving requests clearly from intake to safe delivery.
          </p>
        </section>

        {/* Request Lifecycle */}
        <section className="space-y-5">
          <div className="space-y-1">
            <h2 className="font-heading text-2xl font-bold text-navy">Request Lifecycle</h2>
            <p className="text-sm text-slate">
              Every aid request moves through four transparent stages.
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
        <section id="roles" className="space-y-5 scroll-mt-8">
          <div className="space-y-1">
            <h2 className="font-heading text-2xl font-bold text-navy">Four Coordinated Roles</h2>
            <p className="text-sm text-slate">
              Select a role to see how responsibilities and data access are separated.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="WarmthLink user roles"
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
                    "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors cursor-pointer",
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
                <strong className="font-semibold">Access boundary: </strong>
                {currentGuide.accessNote}
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Advisory AI Note */}
        <section className="rounded-lg border border-amber/40 bg-peach/45 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-navy">
                <Sparkles className="h-4 w-4 text-warning" aria-hidden="true" />
                <span>How Advisory AI Is Used</span>
              </div>
              <h2 className="font-heading text-xl font-bold text-navy">
                AI helps organize — people always decide
              </h2>
              <p className="text-sm leading-relaxed text-slate">
                When enabled, WarmthLink uses AI strictly for advisory parsing, translation, and
                urgency suggestions. It never approves, rejects, or allocates aid on its own.
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 rounded-lg border border-border bg-card p-3.5 md:items-end shrink-0">
              <span className="text-[11px] font-medium uppercase tracking-wide text-slate">
                Example Badge Format
              </span>
              <UrgencyBadge urgency="high" />
            </div>
          </div>
        </section>

        {/* Bottom CTAs */}
        <section className="flex flex-wrap items-center gap-3 pb-4">
          <Button asChild size="lg">
            <Link to="/browse">
              <span>Browse Open Requests</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/privacy">Read Privacy & Safety</Link>
          </Button>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}

export default HowItWorksPage;
