import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { isValidInternalRedirect } from "@/lib/auth";
import type { UserRole } from "@/types/warmthlink";

const ROLE_DISPLAY_NAMES: Record<UserRole, string> = {
  requester: "Community Member",
  donor: "Donor",
  volunteer: "Volunteer Driver",
  admin: "Community Coordinator",
};

export interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: readonly UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { isLoading, isAuthenticated, hasRole, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-12" aria-busy="true">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    const requestedPath = `${location.pathname}${location.search}`;
    const safeRedirect = isValidInternalRedirect(requestedPath) ? requestedPath : "/dashboard";
    return <Navigate to="/login" state={{ from: safeRedirect }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !hasRole(allowedRoles)) {
    const currentRoleLabel = user ? ROLE_DISPLAY_NAMES[user.primaryRole] : "Member";
    const allowedLabels = allowedRoles.map((r) => ROLE_DISPLAY_NAMES[r]).join(" or ");

    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Card className="border-danger/30">
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-danger/10 text-danger">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle>This Section Is Restricted</CardTitle>
            <CardDescription className="leading-relaxed">
              You are currently signed in as a <strong>{currentRoleLabel}</strong>. This page is
              reserved for <strong>{allowedLabels}</strong> accounts to protect community privacy.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button asChild variant="default">
              <Link to="/dashboard">Go to My Workspace</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/browse">Browse Community Needs</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
