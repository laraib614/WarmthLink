import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HandHeart,
  HeartHandshake,
  HelpCircle,
  Lock,
  LogOut,
  MapPin,
  Map as MapIcon,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { useRequests } from "@/hooks/useRequests";
import { useMyRoleRequest, useSubmitRoleRequest } from "@/hooks/useRoleRequests";
import { useStats } from "@/hooks/useStats";
import type { RequestedRole, UserRole } from "@/types/warmthlink";

const REQUESTED_ROLE_LABELS: Record<RequestedRole, string> = {
  requester: "Requester",
  donor: "Donor",
  volunteer: "Volunteer Driver",
  admin: "Coordinator",
};

const UNASSIGNED_META: { label: string; subtitle: string; actions: QuickAction[] } = {
  label: "Pending Role Approval",
  subtitle:
    "Your account is currently browse-only. Once the Lead Coordinator approves your role, your workspace tools will unlock automatically.",
  actions: [
    {
      title: "Browse Community Needs",
      description: "Explore open winter aid requests across nearby neighbourhoods (read-only).",
      to: "/browse",
      cta: "Browse Needs",
      icon: HeartHandshake,
    },
    {
      title: "Neighbourhood Map",
      description: "See general areas where neighbours need support right now.",
      to: "/map",
      cta: "Open Area Map",
      icon: MapIcon,
    },
    {
      title: "How Privacy & Approval Work",
      description: "Learn how role verification and address privacy protect every neighbour.",
      to: "/privacy",
      cta: "Privacy Guide",
      icon: Lock,
    },
  ],
};

interface QuickAction {
  title: string;
  description: string;
  to: string;
  cta: string;
  icon: typeof HandHeart;
}

const ROLE_META: Record<
  UserRole,
  { label: string; subtitle: string; actions: QuickAction[] }
> = {
  requester: {
    label: "Requester",
    subtitle: "Ask for essential supplies safely while keeping your home address private.",
    actions: [
      {
        title: "Ask for Help",
        description: "Share what your household needs—clothing, food, heating, or basic supplies.",
        to: "/requests/new",
        cta: "Start a Request",
        icon: HandHeart,
      },
      {
        title: "Browse Community Needs",
        description: "See active requests and updates across nearby neighbourhoods.",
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
    subtitle: "Discover verified neighbourhood needs and offer matching items directly.",
    actions: [
      {
        title: "Browse Needs & Pledge",
        description: "Filter open requests by category or neighbourhood and offer items you can share.",
        to: "/browse",
        cta: "Find a Need",
        icon: HeartHandshake,
      },
      {
        title: "Neighbourhood Map",
        description: "View general areas where neighbours need support right now.",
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
      },
      {
        title: "Neighbourhood Map",
        description: "Preview general delivery areas across the community.",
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
    label: "Lead Coordinator",
    subtitle: "Review incoming requests, approve account roles, verify needs, and assign trusted volunteers.",
    actions: [
      {
        title: "Open Coordinator Desk",
        description: "Verify pending requests, review priorities, and assign volunteers.",
        to: "/admin",
        cta: "Open Review Queue",
        icon: ClipboardCheck,
      },
      {
        title: "Submit Request for a Neighbour",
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
  const { user, isAuthenticated, hasRole, signOut } = useAuth();
  const navigate = useNavigate();
  const statsQuery = useStats();
  const requestsQuery = useRequests();
  const isAdmin = hasRole(["admin"]);
  const myRoleReqQuery = useMyRoleRequest(isAuthenticated && !isAdmin);
  const submitRoleReq = useSubmitRoleRequest();

  const hasAssignedRole = Boolean(user?.primaryRole);
  const [applyRole, setApplyRole] = useState<RequestedRole>(() => {
    if (!user?.primaryRole) return "requester";
    return user.roles.includes("volunteer") ? "admin" : "volunteer";
  });
  const [applyReason, setApplyReason] = useState("");
  const [applyMessage, setApplyMessage] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);

  const meta = user?.primaryRole ? ROLE_META[user.primaryRole] : UNASSIGNED_META;
  const stats = statsQuery.data;
  const recentRequests = (requestsQuery.data?.items ?? []).slice(0, 4);
  const myRoleReq = myRoleReqQuery.data;

  async function handleRoleApply() {
    setApplyMessage(null);
    setApplyError(null);
    try {
      await submitRoleReq.mutateAsync({
        requestedRole: applyRole,
        reason: applyReason.trim() || undefined,
      });
      setApplyReason("");
      setApplyMessage(
        `Your application for ${REQUESTED_ROLE_LABELS[applyRole]} access was sent to the Lead Coordinator.`
      );
    } catch (err) {
      setApplyError(
        err instanceof Error ? err.message : "Could not submit your role application right now."
      );
    }
  }

  function handleRefreshRoleSession() {
    signOut();
    navigate("/login", { replace: true });
  }

  function countStatus(status: string): number {
    return stats?.byStatus.find((entry) => entry.status === status)?.count ?? 0;
  }

  return (
    <div className="bg-background">
      {/* Midnight Winter Blue Workspace Header */}
      <section className="bg-navy text-white">
        <div className="mx-auto max-w-6xl px-4 py-9 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber">
                {meta.label}
              </p>
              <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
                Welcome back, {user?.name ?? "Neighbour"}
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-white/80">{meta.subtitle}</p>
            </div>
            <Button asChild size="lg" className="shrink-0">
              <Link to={meta.actions[0].to}>
                <span>{meta.actions[0].cta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        {/* Role Access Status / Application Panel (for non-admin accounts) */}
        {isAuthenticated && !isAdmin && (
          <section aria-label="Account role status">
            {myRoleReq?.status === "pending" ? (
              <Alert variant="warning">
                <Clock className="h-4 w-4" aria-hidden="true" />
                <AlertTitle>Role Application Pending Approval</AlertTitle>
                <AlertDescription>
                  Your request for{" "}
                  <strong>{REQUESTED_ROLE_LABELS[myRoleReq.requestedRole]}</strong> access is
                  waiting for review by the Lead Coordinator. Once approved, you&apos;ll unlock
                  that workspace automatically.
                </AlertDescription>
              </Alert>
            ) : myRoleReq?.status === "approved" && !user?.roles.includes(myRoleReq.requestedRole) ? (
              <Alert variant="success">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <AlertTitle>Your Role Was Approved!</AlertTitle>
                    <AlertDescription>
                      The Lead Coordinator approved your{" "}
                      <strong>{REQUESTED_ROLE_LABELS[myRoleReq.requestedRole]}</strong> role. Sign
                      out and sign back in once to activate your new workspace.
                    </AlertDescription>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleRefreshRoleSession}
                    className="shrink-0"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign Out &amp; Activate</span>
                  </Button>
                </div>
              </Alert>
            ) : (
              <div className="rounded-xl border border-border/80 bg-card p-5 shadow-xs">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-heading text-sm font-bold text-navy">
                      <ShieldCheck className="h-4 w-4 text-coral" aria-hidden="true" />
                      <span>
                        {hasAssignedRole
                          ? "Need Donor, Volunteer, or Coordinator Access?"
                          : "Choose Your Role for Lead Coordinator Approval"}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate">
                      {myRoleReq?.status === "rejected"
                        ? `Your previous ${REQUESTED_ROLE_LABELS[myRoleReq.requestedRole]} request was declined. You may submit a new request below for Lead Coordinator review.`
                        : hasAssignedRole
                          ? "Submit a request below and the Lead Coordinator will review and activate your additional role."
                          : "Your account is currently browse-only. Select the role you need below so the Lead Coordinator can approve your workspace."}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <select
                      aria-label="Choose role to apply for"
                      value={applyRole}
                      onChange={(e) => setApplyRole(e.target.value as RequestedRole)}
                      className="h-9 rounded-md border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      {!user?.roles.includes("requester") && (
                        <option value="requester">Requester</option>
                      )}
                      {!user?.roles.includes("donor") && <option value="donor">Donor</option>}
                      {!user?.roles.includes("volunteer") && (
                        <option value="volunteer">Volunteer Driver</option>
                      )}
                      <option value="admin">Coordinator</option>
                    </select>
                    <Input
                      type="text"
                      placeholder="Short note (optional)"
                      value={applyReason}
                      onChange={(e) => setApplyReason(e.target.value)}
                      className="h-9 w-full text-xs sm:w-56"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={submitRoleReq.isPending}
                      onClick={() => void handleRoleApply()}
                      className="shrink-0"
                    >
                      {submitRoleReq.isPending ? "Sending..." : "Request Role"}
                    </Button>
                  </div>
                </div>
                {applyMessage && (
                  <p className="mt-3 text-xs font-medium text-success">{applyMessage}</p>
                )}
                {applyError && (
                  <p className="mt-3 text-xs font-medium text-danger">{applyError}</p>
                )}
              </div>
            )}
          </section>
        )}

        {/* Borderless Community Activity Strip */}
        <section aria-label="Community activity summary">
          {statsQuery.isLoading ? (
            <div className="grid gap-6 sm:grid-cols-4">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-y-6 border-y border-border py-6 sm:grid-cols-4 sm:divide-x sm:divide-border">
              <div className="sm:pr-6">
                <div className="font-heading text-3xl font-bold text-navy">
                  {stats?.totalRequests ?? 0}
                </div>
                <div className="mt-1 text-xs font-medium text-slate">Total Requests</div>
              </div>
              <div className="sm:px-6">
                <div className="font-heading text-3xl font-bold text-warning">
                  {countStatus("pending")}
                </div>
                <div className="mt-1 text-xs font-medium text-slate">Awaiting Review</div>
              </div>
              <div className="sm:px-6">
                <div className="font-heading text-3xl font-bold text-coral">
                  {countStatus("verified") + countStatus("assigned")}
                </div>
                <div className="mt-1 text-xs font-medium text-slate">Verified &amp; Active</div>
              </div>
              <div className="sm:pl-6">
                <div className="font-heading text-3xl font-bold text-success">
                  {countStatus("delivered")}
                </div>
                <div className="mt-1 text-xs font-medium text-slate">Delivered</div>
              </div>
            </div>
          )}
        </section>

        {/* Borderless Role Actions */}
        <section aria-labelledby="workspace-actions-heading" className="space-y-6">
          <h2
            id="workspace-actions-heading"
            className="font-heading text-lg font-bold text-navy"
          >
            What would you like to do?
          </h2>

          <div className="grid gap-5 md:grid-cols-3">
            {meta.actions.map((action, index) => {
              const Icon = action.icon;
              const isPrimary = index === 0;
              return (
                <Link
                  key={action.title}
                  to={action.to}
                  className={`group flex flex-col justify-between gap-5 rounded-xl border p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md ${
                    isPrimary
                      ? "border-coral/35 bg-card"
                      : "border-border/80 bg-card hover:border-coral/40"
                  }`}
                >
                  <div className="space-y-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                        isPrimary ? "bg-coral text-white" : "bg-mist text-navy"
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-heading text-base font-bold text-navy group-hover:text-coral">
                      {action.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate">{action.description}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy group-hover:text-coral">
                    <span>{action.cta}</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Clean Divided List for Latest Requests (No Box Grid) */}
        <section aria-labelledby="recent-needs-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="recent-needs-heading" className="font-heading text-lg font-bold text-navy">
              Latest Community Requests
            </h2>
            <Link
              to="/browse"
              className="inline-flex items-center gap-1 text-sm font-semibold text-coral hover:underline"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {requestsQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : recentRequests.length === 0 ? (
            <p className="py-6 text-sm text-slate">No requests have been submitted yet.</p>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
              {recentRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 transition-colors hover:bg-cream/40 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <Link
                      to={`/requests/${req.id}`}
                      className="font-heading text-sm font-bold text-navy hover:text-coral sm:text-base"
                    >
                      {req.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                        {req.neighborhood}
                      </span>
                      <StatusBadge status={req.status} />
                    </div>
                  </div>
                  <Link
                    to={`/requests/${req.id}`}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-navy hover:text-coral"
                  >
                    <span>Open</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
