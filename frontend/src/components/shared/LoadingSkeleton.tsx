import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface LoadingSkeletonProps {
  variant?: "grid" | "list" | "chart" | "detail";
  count?: number;
  label?: string;
  className?: string;
}

export function LoadingSkeleton({
  variant = "grid",
  count = 6,
  label = "Loading content...",
  className,
}: LoadingSkeletonProps) {
  if (variant === "chart") {
    return (
      <Card
        role="status"
        aria-live="polite"
        aria-label={label}
        className={cn("overflow-hidden", className)}
      >
        <CardHeader className="space-y-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex h-56 items-end gap-4 pt-6">
            <Skeleton className="h-3/5 flex-1 rounded-t-md" />
            <Skeleton className="h-4/5 flex-1 rounded-t-md" />
            <Skeleton className="h-2/5 flex-1 rounded-t-md" />
            <Skeleton className="h-3/4 flex-1 rounded-t-md" />
            <Skeleton className="h-1/2 flex-1 rounded-t-md" />
          </div>
          <div className="flex justify-between gap-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-16" />
          </div>
        </CardContent>
        <span className="sr-only">{label}</span>
      </Card>
    );
  }

  if (variant === "detail") {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={label}
        className={cn("space-y-4", className)}
      >
        <div className="flex gap-2">
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-32 rounded-full" />
        </div>
        <Skeleton className="h-7 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <div className="grid gap-3 pt-2 sm:grid-cols-2">
          <Skeleton className="h-20 rounded-md" />
          <Skeleton className="h-20 rounded-md" />
        </div>
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  if (variant === "list") {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={label}
        className={cn("space-y-3", className)}
      >
        {Array.from({ length: count }).map((_, index) => (
          <Card key={index}>
            <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2 flex-1">
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
              <Skeleton className="h-9 w-28 rounded-md shrink-0" />
            </CardContent>
          </Card>
        ))}
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3", className)}
    >
      {Array.from({ length: count }).map((_, index) => (
        <Card key={index} className="flex flex-col">
          <CardHeader className="space-y-3 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-5 w-28 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="h-5 w-5/6" />
          </CardHeader>
          <CardContent className="flex-1 space-y-3">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Skeleton className="h-5 w-20 rounded-md" />
              <Skeleton className="h-5 w-24 rounded-md" />
              <Skeleton className="h-5 w-16 rounded-md" />
            </div>
            <Skeleton className="h-4 w-40" />
          </CardContent>
          <CardFooter className="justify-between border-t border-border/60 pt-4">
            <Skeleton className="h-5 w-28 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-md" />
          </CardFooter>
        </Card>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}
