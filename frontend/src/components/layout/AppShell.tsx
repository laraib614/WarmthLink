import { useState, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Flame, LogIn, LogOut, Menu, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

interface NavItem {
  to: string;
  label: string;
  visible: boolean;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, hasRole, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: NavItem[] = [
    { to: "/browse", label: "Community Map & Aid", visible: true },
    {
      to: "/requests/new",
      label: "Request Aid",
      visible: !isAuthenticated || hasRole(["requester", "admin"]),
    },
    {
      to: "/volunteer",
      label: "Volunteer Deliveries",
      visible: hasRole(["volunteer", "admin"]),
    },
    {
      to: "/admin",
      label: "NGO Triage",
      visible: hasRole(["admin"]),
    },
  ].filter((item) => item.visible);

  function handleSignOut() {
    signOut();
    setMobileOpen(false);
    navigate("/login");
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-navy/80 bg-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <Link
            to="/browse"
            className="flex items-center gap-2 font-heading text-lg font-bold tracking-tight text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-white">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </span>
            WarmthLink
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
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

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated && user ? (
              <>
                <div className="text-right">
                  <div className="text-xs font-medium text-white">{user.name}</div>
                  <Badge className="bg-amber/20 text-amber border-amber/30 text-[10px] capitalize">
                    {user.primaryRole}
                  </Badge>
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

        {mobileOpen && (
          <div className="border-t border-white/10 bg-navy px-4 pb-4 pt-2 md:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-md px-3 py-2 text-sm font-medium ${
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
                    {user.name} ({user.primaryRole})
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

      <footer className="border-t border-border bg-card py-5 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4">
          <span>WarmthLink — Privacy-first community aid coordination</span>
          <span>Exact addresses are never exposed publicly · AI recommendations are advisory only</span>
        </div>
      </footer>
    </div>
  );
}
