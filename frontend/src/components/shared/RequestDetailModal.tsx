import type { ReactNode } from "react";
import { Calendar, HeartHandshake, Lock, MapPin, Sparkles, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import type { PublicAidRequest } from "@/types/warmthlink";
import { CategoryChip } from "./CategoryChip";
import { StatusBadge } from "./StatusBadge";
import { UrgencyBadge } from "./UrgencyBadge";

function formatPostedDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "Recently posted";
  return parsed.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export interface RequestDetailModalProps {
  request: PublicAidRequest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actionSlot?: ReactNode;
  onPledgeClick?: (request: PublicAidRequest) => void;
}

export function RequestDetailModal({
  request,
  open,
  onOpenChange,
  actionSlot,
  onPledgeClick,
}: RequestDetailModalProps) {
  return (
    <Dialog open={open && request !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto bg-card">
        {request && (
          <>
            <DialogHeader className="space-y-3 pr-6">
              <div className="flex flex-wrap items-center gap-2">
                <CategoryChip category={request.category} />
                <StatusBadge status={request.status} />
                <UrgencyBadge urgency={request.urgencyAdvisory} />
              </div>
              <DialogTitle className="text-xl font-bold leading-snug text-navy">
                {request.title}
              </DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                  <strong className="font-medium text-navy">{request.neighborhood}</strong>
                  <span>(approximate area)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{formatPostedDate(request.createdAt)}</span>
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5 py-1 text-sm">
              <div className="space-y-1.5">
                <h4 className="font-heading text-xs font-semibold uppercase tracking-wide text-slate">
                  Request Details
                </h4>
                <p className="leading-relaxed text-navy">{request.description}</p>
              </div>

              <div className="space-y-2">
                <h4 className="font-heading text-xs font-semibold uppercase tracking-wide text-slate">
                  Requested Items ({request.items.length})
                </h4>
                {request.items.length > 0 ? (
                  <ul className="flex flex-wrap gap-2">
                    {request.items.map((item, idx) => (
                      <li
                        key={`${request.id}-detail-item-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-cream px-2.5 py-1 text-xs font-medium text-navy"
                      >
                        <Tag className="h-3 w-3 shrink-0 text-amber" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate">No individual items listed.</p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-mist/60 p-3.5">
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-navy">
                    <Lock className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                    <span>Privacy Protected</span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate">
                    Only the approximate neighborhood is shown publicly. Exact street addresses are
                    shared strictly with the assigned volunteer after coordinator verification.
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-peach/50 p-3.5">
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-navy">
                    <Sparkles className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                    <span>Coordinator Reviewed</span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate">
                    Priority badges are helpful suggestions only. Real local coordinators review,
                    verify, and coordinate every neighbor&apos;s request.
                  </p>
                </div>
              </div>
            </div>

            <Separator />

            <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between sm:space-x-0">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {actionSlot}
                {onPledgeClick && request.status !== "delivered" && (
                  <Button type="button" onClick={() => onPledgeClick(request)}>
                    <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                    <span>Pledge support</span>
                  </Button>
                )}
              </div>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
