import type { ReactNode } from "react";
import { Calendar, Eye, MapPin, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { PublicAidRequest } from "@/types/warmthlink";
import { CategoryChip } from "./CategoryChip";
import { StatusBadge } from "./StatusBadge";
import { UrgencyBadge } from "./UrgencyBadge";

function formatShortDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "Recently posted";
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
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

  return (
    <Card
      className={cn(
        "group flex h-full flex-col border-border bg-card transition-all hover:border-coral/50 hover:shadow-sm",
        className
      )}
    >
      <CardHeader className="space-y-3 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CategoryChip category={request.category} />
          <StatusBadge status={request.status} />
        </div>
        <CardTitle className="text-base font-bold text-navy sm:text-lg leading-snug">
          {request.title}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3.5 text-sm">
        <p className="line-clamp-2 leading-relaxed text-slate">{request.description}</p>

        {request.items.length > 0 && (
          <div className="space-y-1.5" aria-label="Requested items">
            <div className="flex flex-wrap items-center gap-1.5">
              {visibleItems.map((item, idx) => (
                <span
                  key={`${request.id}-item-${idx}`}
                  className="inline-flex items-center gap-1 rounded-md border border-border/80 bg-cream px-2 py-0.5 text-xs font-medium text-navy"
                >
                  <Tag className="h-3 w-3 shrink-0 text-amber" aria-hidden="true" />
                  <span>{item}</span>
                </span>
              ))}
              {remainingCount > 0 && (
                <span className="inline-flex items-center rounded-md bg-mist px-2 py-0.5 text-xs font-medium text-slate">
                  +{remainingCount} more
                </span>
              )}
            </div>
          </div>
        )}

        <div className="mt-auto space-y-1.5 pt-1 text-xs text-slate">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-coral" aria-hidden="true" />
            <span className="font-medium text-navy">{request.neighborhood}</span>
            <span className="text-slate/80">(approx. area)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate/80" aria-hidden="true" />
            <span>Posted {formatShortDate(request.createdAt)}</span>
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border/70 bg-cream/40 px-5 py-3.5">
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
