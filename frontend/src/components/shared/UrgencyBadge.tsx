import { AlertCircle, AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UrgencyLevel } from "@/types/warmthlink";

export const URGENCY_LABELS: Record<UrgencyLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const URGENCY_OPTIONS: { value: UrgencyLevel; label: string }[] = [
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const URGENCY_STYLES: Record<UrgencyLevel, { icon: typeof Info; text: string }> = {
  high: { icon: AlertTriangle, text: "text-danger" },
  medium: { icon: AlertCircle, text: "text-warning" },
  low: { icon: Info, text: "text-slate" },
};

export interface UrgencyBadgeProps {
  urgency: UrgencyLevel;
  className?: string;
}

export function UrgencyBadge({ urgency, className }: UrgencyBadgeProps) {
  const style = URGENCY_STYLES[urgency];
  const Icon = style.icon;
  const label = URGENCY_LABELS[urgency];

  return (
    <span
      title="Suggested priority — reviewed by a local coordinator."
      aria-label={`${label} Priority`}
      className={cn(
        "inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap",
        style.text,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label} Priority</span>
    </span>
  );
}
