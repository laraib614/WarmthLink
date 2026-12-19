import type { ReactNode } from "react";
import { ArrowRight, Calendar, MapPin } from "lucide-react";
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
    <article
      className={cn(
        "group flex h-full flex-col rounded-xl border border-border/80 bg-card p-5 shadow-xs transition-all hover:border-coral/45 hover:shadow-md",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 pb-2.5">
        <CategoryChip category={request.category} />
        <StatusBadge status={request.status} />
      </div>

      <h3 className="font-heading text-base font-bold leading-snug text-navy sm:text-lg">
        {request.title}
      </h3>

      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate">
        {request.description}
      </p>

      {request.items.length > 0 && (
        <p className="mt-3 text-xs leading-relaxed text-navy">
          <span className="font-semibold text-slate">Needed: </span>
          <span>{itemsSummary}</span>
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs text-slate">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-coral" aria-hidden="true" />
          <span className="font-medium text-navy">{request.neighborhood}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-slate/80" aria-hidden="true" />
          <span>{formatShortDate(request.createdAt)}</span>
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3.5">
        <UrgencyBadge urgency={request.urgencyAdvisory} />

        <div className="flex items-center gap-3">
          {actionSlot}
          {onSelect && (
            <button
              type="button"
              onClick={() => onSelect(request)}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-navy transition-colors hover:text-coral"
            >
              <span>Details</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
