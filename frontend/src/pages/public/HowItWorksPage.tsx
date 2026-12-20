import { useState } from "react";
import {
  ArrowRight,
  ClipboardList,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/warmthlink";
import { StatusBadge } from "@/components/shared/StatusBadge";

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
    summary: "Neighbours and families asking for winter clothing, groceries, heating, or basic supplies.",
    steps: [
      "Share what you need in plain words—you can optionally use our quick-fill helper to organize your list faster.",
      "Pick your general neighbourhood on the map so donors can find nearby needs without seeing your home address.",
      "Enter your exact delivery address privately so only your assigned volunteer knows where to deliver.",
      "Follow your request step by step from Pending to Verified, Assigned, and Delivered.",
    ],
    accessNote: "Only you, local coordinators, and your assigned volunteer can view your delivery address.",
  },
  {
    role: "donor",
    label: "Community Donors",
    icon: HeartHandshake,
    summary: "Neighbours and local supporters offering warm blankets, coats, food, or essential items.",
    steps: [
      "Browse open requests by category, status, or neighbourhood—or explore the general area map.",
      "Review the requested items while keeping recipient home addresses completely private.",
      "Offer matching items with a convenient drop-off or pickup time window.",
      "Coordinate handoff smoothly with local volunteers to deliver warmth safely.",
    ],
    accessNote: "Donors see public needs and general neighbourhood areas only.",
  },
  {
    role: "volunteer",
    label: "Volunteer Drivers",
    icon: Truck,
    summary: "Trusted local helpers delivering verified items right to a neighbour's door.",
    steps: [
      "Receive a delivery assignment once a coordinator verifies the request and supplies are ready.",
      "Open your personal delivery queue and click to reveal the exact address for that assigned trip.",
      "Drop off the items respectfully following any private notes provided by the household.",
      "Mark the delivery complete so coordinators and neighbours know the items arrived safely.",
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
    accessNote: "Coordinators oversee verification, volunteer assignment, and neighbourhood outreach.",
  },
];

const LIFECYCLE = [
  {
    status: "pending" as const,
    title: "1. Request Shared",
    description:
      "A neighbour shares the items they need and their general neighbourhood, with exact delivery details kept private.",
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
            WarmthLink makes it simple, respectful, and safe for neighbours to ask for help, donate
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
          <div className="grid gap-8 border-t border-border pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {LIFECYCLE.map((stage) => (
              <div key={stage.status} className="space-y-2.5">
                <StatusBadge status={stage.status} />
                <h3 className="font-heading text-base font-bold text-navy">{stage.title}</h3>
                <p className="text-sm leading-relaxed text-slate">{stage.description}</p>
              </div>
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
            className="flex gap-6 overflow-x-auto border-b border-border"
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
                    "inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 pb-2.5 text-sm font-semibold transition-colors",
                    isSelected
                      ? "border-coral text-navy"
                      : "border-transparent text-slate hover:text-navy"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{guide.label}</span>
                </button>
              );
            })}
          </div>

          <div
            className="rounded-xl border border-border/80 bg-card p-6 shadow-xs sm:p-8"
            role="tabpanel"
          >
            <div className="flex items-start gap-3 border-b border-border pb-5">
              <ActiveIcon className="mt-1 h-5 w-5 shrink-0 text-coral" aria-hidden="true" />
              <div>
                <h3 className="font-heading text-xl font-bold text-navy">{currentGuide.label}</h3>
                <p className="mt-1 text-sm text-slate">{currentGuide.summary}</p>
              </div>
            </div>

            <ol className="mt-6 space-y-3.5">
              {currentGuide.steps.map((step, idx) => (
                <li key={idx} className="flex gap-3 text-sm leading-relaxed text-navy">
                  <span className="font-heading text-xs font-bold text-coral pt-1">
                    0{idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            <div className="mt-6 flex items-center gap-2 border-t border-border/70 pt-4 text-xs text-slate">
              <Lock className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
              <span>{currentGuide.accessNote}</span>
            </div>
          </div>
        </section>

        {/* Clean Action Banner */}
        <section className="rounded-2xl border border-border/80 bg-mist p-6 text-navy shadow-xs sm:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl space-y-2">
              <h2 className="font-heading text-xl font-bold text-navy sm:text-2xl">
                Ready to get involved?
              </h2>
              <p className="text-sm leading-relaxed text-slate">
                Every request on WarmthLink is reviewed by local coordinators before delivery so
                neighbours receive the right help safely.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5 shrink-0">
              <Button asChild size="lg">
                <Link to="/browse">
                  <span>Browse Community Needs</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Link
                to="/privacy"
                className="text-sm font-semibold text-navy underline-offset-4 transition-colors hover:text-coral hover:underline"
              >
                Privacy &amp; Safety
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default HowItWorksPage;
