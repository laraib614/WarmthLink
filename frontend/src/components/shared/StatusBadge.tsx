import { CheckCircle2, Clock, ShieldCheck, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RequestStatus } from "@/types/warmthlink";

export const STATUS_LABELS: Record<RequestStatus, string> = {
  pending: "Pending",
  verified: "Verified",
  assigned: "Assigned",
  delivered: "Delivered",
};

export const STATUS_DESCRIPTIONS: Record<RequestStatus, string> = {
  pending: "Awaiting human review by a coordinator",
  verified: "Reviewed and verified for community support",
  assigned: "Assigned to a verified volunteer for delivery",
  delivered: "Aid delivered and confirmed",
};

export const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: "pending", label: STATUS_LABELS.pending },
  { value: "verified", label: STATUS_LABELS.verified },
  { value: "assigned", label: STATUS_LABELS.assigned },
  { value: "delivered", label: STATUS_LABELS.delivered },
];

const STATUS_CONFIG: Record<
  RequestStatus,
  {
    icon: typeof Clock;
    variant: "warning" | "success" | "secondary" | "outline";
    className?: string;
  }
> = {
  pending: {
    icon: Clock,
    variant: "warning",
  },
  verified: {
    icon: ShieldCheck,
    variant: "outline",
    className: "border-navy/20 bg-mist text-navy",
  },
  assigned: {
    icon: Truck,
    variant: "secondary",
    className: "border-amber/40 bg-peach text-navy",
  },
  delivered: {
    icon: CheckCircle2,
    variant: "success",
  },
};

export interface StatusBadgeProps {
  status: RequestStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;
  const label = STATUS_LABELS[status];

  return (
    <Badge
      variant={config.variant}
      title={STATUS_DESCRIPTIONS[status]}
      aria-label={`Status: ${label}`}
      className={cn("gap-1 whitespace-nowrap font-medium", config.className, className)}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </Badge>
  );
}
