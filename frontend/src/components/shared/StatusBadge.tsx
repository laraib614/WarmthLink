import { cn } from "@/lib/utils";
import type { RequestStatus } from "@/types/warmthlink";

export const STATUS_LABELS: Record<RequestStatus, string> = {
  pending: "Pending",
  verified: "Verified",
  assigned: "Assigned",
  delivered: "Delivered",
};

export const STATUS_DESCRIPTIONS: Record<RequestStatus, string> = {
  pending: "Awaiting review by a coordinator",
  verified: "Verified for community support",
  assigned: "Assigned to a volunteer for delivery",
  delivered: "Delivered and confirmed",
};

export const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: "pending", label: STATUS_LABELS.pending },
  { value: "verified", label: STATUS_LABELS.verified },
  { value: "assigned", label: STATUS_LABELS.assigned },
  { value: "delivered", label: STATUS_LABELS.delivered },
];

const STATUS_STYLES: Record<RequestStatus, { dot: string; text: string }> = {
  pending: { dot: "bg-warning", text: "text-warning" },
  verified: { dot: "bg-navy", text: "text-navy" },
  assigned: { dot: "bg-coral", text: "text-coral" },
  delivered: { dot: "bg-success", text: "text-success" },
};

export interface StatusBadgeProps {
  status: RequestStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const style = STATUS_STYLES[status];
  const label = STATUS_LABELS[status];

  return (
    <span
      title={STATUS_DESCRIPTIONS[status]}
      aria-label={`Status: ${label}`}
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap",
        style.text,
        className
      )}
    >
      <span className={cn("h-2 w-2 rounded-full", style.dot)} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
