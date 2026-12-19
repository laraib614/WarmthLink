import { HeartHandshake, Lock, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Separator } from "@/components/ui/separator";

export function AppFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-navy text-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 sm:col-span-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-heading text-xl font-bold tracking-tight text-white transition-opacity hover:opacity-90"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-coral text-white">
                <HeartHandshake className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <span>WarmthLink</span>
            </Link>
            <p className="max-w-md text-sm leading-relaxed text-white/80">
              Privacy-first community aid coordination connecting neighbors in need with donors,
              verified volunteers, and local coordinators.
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-xs text-white/80">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                <Lock className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
                Home addresses kept private
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                <Sparkles className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
                Reviewed by local coordinators
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-amber">
              Explore
            </h3>
            <ul className="space-y-2 text-sm text-white/85">
              <li>
                <Link to="/" className="transition-colors hover:text-amber">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/browse" className="transition-colors hover:text-amber">
                  Browse Requests
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="transition-colors hover:text-amber">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-amber">
              Trust & Safety
            </h3>
            <ul className="space-y-2 text-sm text-white/85">
              <li>
                <Link to="/privacy" className="transition-colors hover:text-amber">
                  Privacy & Safety
                </Link>
              </li>
              <li>
                <Link to="/how-it-works#roles" className="transition-colors hover:text-amber">
                  Roles & Verification
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <Separator className="my-8 bg-white/15" />

        <div className="flex flex-col gap-2 text-xs text-white/70 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} WarmthLink. Built for safe, community-led aid coordination.</p>
          <p>Exact addresses are never displayed on public pages or public maps.</p>
        </div>
      </div>
    </footer>
  );
}
