import { AlertCircle, AlertTriangle, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { UrgencyLevel } from "@/types/warmthlink";

export const URGENCY_LABELS: Record<UrgencyLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const URGENCY_OPTIONS: { value: UrgencyLevel; label: string }[] = [
  { value: "high", label: "High Priority (Suggested)" },
  { value: "medium", label: "Medium Priority (Suggested)" },
  { value: "low", label: "Low Priority (Suggested)" },
];

const URGENCY_CONFIG: Record<
  UrgencyLevel,
  {
    icon: typeof Info;
    variant: "danger" | "warning" | "muted";
  }
> = {
  high: {
    icon: AlertTriangle,
    variant: "danger",
  },
  medium: {
    icon: AlertCircle,
    variant: "warning",
  },
  low: {
    icon: Info,
    variant: "muted",
  },
};

export interface UrgencyBadgeProps {
  urgency: UrgencyLevel;
  className?: string;
}

export function UrgencyBadge({ urgency, className }: UrgencyBadgeProps) {
  const config = URGENCY_CONFIG[urgency];
  const Icon = config.icon;
  const label = URGENCY_LABELS[urgency];

  return (
    <Badge
      variant={config.variant}
      title="Suggested priority only — always reviewed and confirmed by a local coordinator."
      aria-label={`Priority: ${label} (Suggested)`}
      className={cn("gap-1 whitespace-nowrap font-medium", className)}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
      <span className="opacity-75" aria-hidden="true">
        ·
      </span>
      <span className="text-[11px] font-semibold uppercase tracking-wide opacity-90">
        Advisory
      </span>
    </Badge>
  );
}
