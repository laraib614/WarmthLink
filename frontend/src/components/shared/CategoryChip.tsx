import {
  Flame,
  HeartPulse,
  Home,
  Package,
  Shirt,
  UtensilsCrossed,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AidCategory } from "@/types/warmthlink";

export const CATEGORY_LABELS: Record<AidCategory, string> = {
  winter_clothing: "Winter Clothing",
  food: "Food & Pantry",
  shelter: "Shelter",
  medical: "Medical",
  heating: "Heating",
  other: "Other",
};

export const CATEGORY_OPTIONS: { value: AidCategory; label: string }[] = [
  { value: "winter_clothing", label: CATEGORY_LABELS.winter_clothing },
  { value: "food", label: CATEGORY_LABELS.food },
  { value: "shelter", label: CATEGORY_LABELS.shelter },
  { value: "medical", label: CATEGORY_LABELS.medical },
  { value: "heating", label: CATEGORY_LABELS.heating },
  { value: "other", label: CATEGORY_LABELS.other },
];

const CATEGORY_ICONS: Record<AidCategory, typeof Package> = {
  winter_clothing: Shirt,
  food: UtensilsCrossed,
  shelter: Home,
  medical: HeartPulse,
  heating: Flame,
  other: Package,
};

export interface CategoryChipProps {
  category: AidCategory;
  className?: string;
}

export function CategoryChip({ category, className }: CategoryChipProps) {
  const Icon = CATEGORY_ICONS[category];
  const label = CATEGORY_LABELS[category];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-peach/70 px-2.5 py-0.5 text-xs font-medium text-navy whitespace-nowrap",
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-coral" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
