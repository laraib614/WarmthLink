import { useState, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ClipboardCheck,
  Flame,
  HandHeart,
  HeartHandshake,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map as MapIcon,
  Menu,
  Truck,
  X,
} from "lucide-react";
import { AppFooter } from "@/components/shared/AppFooter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import type { UserRole } from "@/types/warmthlink";

const ROLE_LABELS: Record<UserRole, string> = {
  requester: "Requester",
  donor: "Donor",
  volunteer: "Volunteer Driver",
  admin: "Lead Coordinator",
};

interface PublicNavItem {
  to: string;
  label: string;
  end?: boolean;
}

interface WorkspaceTab {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  visible: boolean;
}

const PUBLIC_NAV: PublicNavItem[] = [
  { to: "/", label: "Home", end: true },
  { to: "/browse", label: "Community Needs" },
  { to: "/map", label: "Area Map" },
  { to: "/how-it-works", label: "How It Works" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, hasRole, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const hasAssignedRole = Boolean(user && user.roles.length > 0);
  const roleLabel = user?.primaryRole ? ROLE_LABELS[user.primaryRole] : "Pending Approval";

  const workspaceTabs: WorkspaceTab[] = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, visible: true },
    {
      to: "/admin",
      label: "Coordinator Desk",
      icon: ClipboardCheck,
      visible: hasAssignedRole && hasRole(["admin"]),
    },
    {
      to: "/volunteer",
      label: "My Deliveries",
      icon: Truck,
      visible: hasAssignedRole && hasRole(["volunteer", "admin"]),
    },
    {
      to: "/requests/new",
      label: "Ask for Help",
      icon: HandHeart,
      visible: hasAssignedRole && hasRole(["requester", "admin"]),
    },
    { to: "/browse", label: "Browse Needs", icon: HeartHandshake, visible: true },
    {
      to: "/map",
      label: "Area Map",
      icon: MapIcon,
      visible: !hasRole(["admin"]),
    },
  ].filter((tab) => tab.visible);

  function handleSignOut() {
    signOut();
    setMobileOpen(false);
    navigate("/", { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Unified Role-Aware Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-navy/80 bg-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link
            to={isAuthenticated ? "/dashboard" : "/"}
            className="flex shrink-0 items-center gap-2 font-heading text-lg font-bold tracking-tight text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>WarmthLink</span>
          </Link>

          {isAuthenticated && user ? (
            <nav
              className="hidden items-center gap-1 md:flex"
              aria-label="Workspace navigation"
            >
              {workspaceTabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <NavLink
                    key={tab.to}
                    to={tab.to}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-white/15 text-amber"
                          : "text-white/85 hover:bg-white/10 hover:text-white"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          ) : (
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
              {PUBLIC_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-white/15 text-amber"
                        : "text-white/85 hover:bg-white/10 hover:text-white"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          )}

          <div className="hidden shrink-0 items-center gap-3 md:flex">
            {isAuthenticated && user ? (
              <>
                <div className="text-right leading-tight">
                  <div className="text-xs font-semibold text-white">{user.name}</div>
                  <div className="text-[11px] font-medium text-amber">{roleLabel}</div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
                  onClick={handleSignOut}
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign Out
                </Button>
              </>
            ) : (
              <Button asChild size="sm">
                <Link to="/login">
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign In
                </Link>
              </Button>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/10 hover:text-white md:hidden"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-white/10 bg-navy px-4 pb-4 pt-2 md:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {isAuthenticated && user
                ? workspaceTabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <NavLink
                        key={tab.to}
                        to={tab.to}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                            isActive ? "bg-white/15 text-amber" : "text-white/85 hover:bg-white/10"
                          }`
                        }
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span>{tab.label}</span>
                      </NavLink>
                    );
                  })
                : PUBLIC_NAV.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `rounded-lg px-3 py-2 text-sm font-medium ${
                          isActive ? "bg-white/15 text-amber" : "text-white/85 hover:bg-white/10"
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
            </nav>
            <div className="mt-3 border-t border-white/10 pt-3">
              {isAuthenticated && user ? (
                <div className="flex items-center justify-between">
                  <div className="text-xs text-white/90">
                    {user.name} · {roleLabel}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-white/25 bg-transparent text-white hover:bg-white/10"
                    onClick={handleSignOut}
                  >
                    Sign Out
                  </Button>
                </div>
              ) : (
                <Button asChild size="sm" className="w-full" onClick={() => setMobileOpen(false)}>
                  <Link to="/login">Sign In</Link>
                </Button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <AppFooter />
    </div>
  );
}
