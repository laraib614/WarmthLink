import type { ReactNode } from "react";
import { Calendar, Eye, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { PublicAidRequest } from "@/types/warmthlink";
import { CategoryChip } from "./CategoryChip";
import { StatusBadge } from "./StatusBadge";
import { UrgencyBadge } from "./UrgencyBadge";

function formatShortDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "Recently";
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export interface RequestCardProps {
  request: PublicAidRequest;
  onSelect?: (request: PublicAidRequest) => void;
  actionSlot?: ReactNode;
  className?: string;
}

export function RequestCard({ request, onSelect, actionSlot, className }: RequestCardProps) {
  const visibleItems = request.items.slice(0, 3);
  const remainingCount = request.items.length - visibleItems.length;
  const itemsSummary =
    visibleItems.join(", ") + (remainingCount > 0 ? ` +${remainingCount} more` : "");

  return (
    <Card
      className={cn(
        "group flex h-full flex-col border-border bg-card transition-colors hover:border-coral/40",
        className
      )}
    >
      <CardHeader className="space-y-2.5 pb-3">
        <div className="flex items-center justify-between gap-2">
          <CategoryChip category={request.category} />
          <StatusBadge status={request.status} />
        </div>
        <CardTitle className="text-base font-bold leading-snug text-navy sm:text-lg">
          {request.title}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3.5 text-sm">
        <p className="line-clamp-2 leading-relaxed text-slate">{request.description}</p>

        {request.items.length > 0 && (
          <p className="text-xs leading-relaxed text-navy">
            <span className="font-semibold text-slate">Needed: </span>
            <span>{itemsSummary}</span>
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-slate">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-coral" aria-hidden="true" />
            <span className="font-medium text-navy">{request.neighborhood}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate/80" aria-hidden="true" />
            <span>{formatShortDate(request.createdAt)}</span>
          </span>
        </div>
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border/60 px-5 py-3.5">
        <UrgencyBadge urgency={request.urgencyAdvisory} />

        <div className="flex items-center gap-2">
          {actionSlot}
          {onSelect && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onSelect(request)}
              className="border-navy/20 text-navy hover:bg-peach hover:text-navy"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View details</span>
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}
