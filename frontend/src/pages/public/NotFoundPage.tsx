import { ArrowLeft, Compass, Home, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { AppFooter } from "@/components/shared/AppFooter";

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-peach text-coral shadow-xs">
          <Compass className="h-8 w-8" aria-hidden="true" />
        </div>

        <p className="font-heading text-sm font-bold uppercase tracking-widest text-coral">
          404 · Page Not Found
        </p>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-navy sm:text-4xl">
          We couldn’t find that page
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate sm:text-base">
          The link may have moved or been mistyped. You can head back home or browse current
          community aid requests.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/">
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Return Home</span>
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/browse">
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Browse Requests</span>
            </Link>
          </Button>
          <Button type="button" size="lg" variant="ghost" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Go Back</span>
          </Button>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}

export default NotFoundPage;
