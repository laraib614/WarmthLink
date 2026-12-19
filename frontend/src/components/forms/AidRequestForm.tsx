import { type ReactNode, useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Lock, Plus, Send, Sparkles, X } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { AidCategory } from "@/types/warmthlink";
import { CATEGORY_OPTIONS } from "@/components/shared/CategoryChip";

const AID_CATEGORY_VALUES: [AidCategory, ...AidCategory[]] = [
  "winter_clothing",
  "food",
  "shelter",
  "medical",
  "heating",
  "other",
];

export const aidRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Please enter a brief title (at least 5 characters).")
    .max(120, "Title must be 120 characters or fewer."),
  category: z.enum(AID_CATEGORY_VALUES, {
    errorMap: () => ({ message: "Please select an aid category." }),
  }),
  description: z
    .string()
    .trim()
    .min(15, "Please describe the need in at least 15 characters.")
    .max(1500, "Description must be 1,500 characters or fewer."),
  items: z
    .array(z.string().trim().min(1, "Item cannot be empty."))
    .min(1, "Add at least one requested item.")
    .max(20, "You can list up to 20 items per request."),
  neighborhood: z
    .string()
    .trim()
    .min(2, "Please provide a general neighborhood or district.")
    .max(100, "Neighborhood name must be 100 characters or fewer."),
  urgencyNote: z
    .string()
    .trim()
    .max(400, "Urgency note must be 400 characters or fewer.")
    .optional(),
});

export type AidRequestFormValues = z.infer<typeof aidRequestSchema>;

export interface AidRequestFormProps {
  prefillValues?: Partial<AidRequestFormValues>;
  mapSlot?: ReactNode;
  uploadSlot?: ReactNode;
  aiAssistSlot?: ReactNode;
  onSubmit: (values: AidRequestFormValues) => Promise<void>;
  isSubmitting: boolean;
  submitLabel?: string;
  className?: string;
}

function parseItemInput(raw: string): string[] {
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function AidRequestForm({
  prefillValues,
  mapSlot,
  uploadSlot,
  aiAssistSlot,
  onSubmit,
  isSubmitting,
  submitLabel = "Submit Aid Request",
  className,
}: AidRequestFormProps) {
  const [itemDraft, setItemDraft] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AidRequestFormValues>({
    resolver: zodResolver(aidRequestSchema),
    defaultValues: {
      title: prefillValues?.title ?? "",
      category: prefillValues?.category ?? "winter_clothing",
      description: prefillValues?.description ?? "",
      items: prefillValues?.items ?? [],
      neighborhood: prefillValues?.neighborhood ?? "",
      urgencyNote: prefillValues?.urgencyNote ?? "",
    },
  });

  const currentItems = watch("items");

  useEffect(() => {
    if (!prefillValues) return;
    if (prefillValues.title !== undefined) {
      setValue("title", prefillValues.title, { shouldValidate: true, shouldDirty: true });
    }
    if (prefillValues.category !== undefined) {
      setValue("category", prefillValues.category, { shouldValidate: true, shouldDirty: true });
    }
    if (prefillValues.description !== undefined) {
      setValue("description", prefillValues.description, { shouldValidate: true, shouldDirty: true });
    }
    if (prefillValues.items !== undefined) {
      setValue("items", prefillValues.items, { shouldValidate: true, shouldDirty: true });
    }
    if (prefillValues.neighborhood !== undefined) {
      setValue("neighborhood", prefillValues.neighborhood, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
    if (prefillValues.urgencyNote !== undefined) {
      setValue("urgencyNote", prefillValues.urgencyNote, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  }, [prefillValues, setValue]);

  const handleAddItems = () => {
    const parsed = parseItemInput(itemDraft);
    if (parsed.length === 0) return;

    const merged = Array.from(new Set([...currentItems, ...parsed])).slice(0, 20);
    setValue("items", merged, { shouldValidate: true, shouldDirty: true });
    setItemDraft("");
  };

  const handleRemoveItem = (indexToRemove: number) => {
    const next = currentItems.filter((_, index) => index !== indexToRemove);
    setValue("items", next, { shouldValidate: true, shouldDirty: true });
  };

  const onValidSubmit = async (values: AidRequestFormValues) => {
    setSubmitError(null);
    try {
      const pendingItems = parseItemInput(itemDraft);
      const finalItems =
        pendingItems.length > 0
          ? Array.from(new Set([...values.items, ...pendingItems])).slice(0, 20)
          : values.items;

      await onSubmit({
        ...values,
        items: finalItems,
        urgencyNote: values.urgencyNote?.trim() || undefined,
      });
      setItemDraft("");
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "We could not submit your request. Please check your details and try again."
      );
    }
  };

  return (
    <Card className={cn("border-border bg-card shadow-xs", className)}>
      <CardHeader className="space-y-1.5 border-b border-border/70 bg-cream/50">
        <CardTitle className="text-xl font-bold text-navy">Submit an Aid Request</CardTitle>
        <CardDescription>
          Share what support is needed. Every request is reviewed by a human coordinator before
          being verified for community support.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6 pt-6">
        {aiAssistSlot && (
          <div className="rounded-lg border border-amber/40 bg-peach/45 p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-navy">
              <Sparkles className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
              <span>Optional AI Assist (Advisory Only)</span>
            </div>
            {aiAssistSlot}
          </div>
        )}

        {submitError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit(onValidSubmit)} noValidate className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="aid-title">
                Request Title <span className="text-danger">*</span>
              </Label>
              <Input
                id="aid-title"
                placeholder="e.g., Winter coats and thermal blankets for family of four"
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? "aid-title-error" : undefined}
                disabled={isSubmitting}
                {...register("title")}
              />
              {errors.title && (
                <p id="aid-title-error" role="alert" className="text-xs font-medium text-danger">
                  {errors.title.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="aid-category">
                Category <span className="text-danger">*</span>
              </Label>
              <Controller
                name="category"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(value) => field.onChange(value as AidCategory)}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger
                      id="aid-category"
                      aria-invalid={Boolean(errors.category)}
                      aria-describedby={errors.category ? "aid-category-error" : undefined}
                    >
                      <SelectValue placeholder="Choose a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORY_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.category && (
                <p id="aid-category-error" role="alert" className="text-xs font-medium text-danger">
                  {errors.category.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="aid-neighborhood">
                Neighborhood / District <span className="text-danger">*</span>
              </Label>
              <Input
                id="aid-neighborhood"
                placeholder="e.g., Northside Community District"
                aria-invalid={Boolean(errors.neighborhood)}
                aria-describedby={
                  errors.neighborhood ? "aid-neighborhood-error" : "aid-neighborhood-hint"
                }
                disabled={isSubmitting}
                {...register("neighborhood")}
              />
              <p id="aid-neighborhood-hint" className="text-xs text-slate">
                General area only — do not include street numbers here.
              </p>
              {errors.neighborhood && (
                <p
                  id="aid-neighborhood-error"
                  role="alert"
                  className="text-xs font-medium text-danger"
                >
                  {errors.neighborhood.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="aid-description">
              Description <span className="text-danger">*</span>
            </Label>
            <Textarea
              id="aid-description"
              placeholder="Explain what is needed, sizing or dietary notes, and any helpful context for coordinators..."
              className="min-h-[112px]"
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? "aid-description-error" : undefined}
              disabled={isSubmitting}
              {...register("description")}
            />
            {errors.description && (
              <p
                id="aid-description-error"
                role="alert"
                className="text-xs font-medium text-danger"
              >
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="aid-item-input">
              Needed Items <span className="text-danger">*</span>
            </Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="aid-item-input"
                value={itemDraft}
                onChange={(e) => setItemDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddItems();
                  }
                }}
                placeholder="Type item(s) separated by commas, e.g., 2 adult coats, 4 blankets"
                aria-invalid={Boolean(errors.items)}
                aria-describedby={errors.items ? "aid-items-error" : "aid-items-hint"}
                disabled={isSubmitting}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={handleAddItems}
                disabled={isSubmitting || itemDraft.trim().length === 0}
                className="shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add item</span>
              </Button>
            </div>
            <p id="aid-items-hint" className="text-xs text-slate">
              Press Enter or click “Add item”. You can enter multiple items separated by commas.
            </p>

            {currentItems.length > 0 && (
              <ul className="flex flex-wrap gap-2 pt-1" aria-label="Added requested items">
                {currentItems.map((item, idx) => (
                  <li
                    key={`${item}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-peach/70 py-1 pl-3 pr-2 text-xs font-medium text-navy"
                  >
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      disabled={isSubmitting}
                      aria-label={`Remove ${item}`}
                      className="rounded-full p-0.5 text-slate transition-colors hover:bg-card hover:text-danger cursor-pointer"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {errors.items && (
              <p id="aid-items-error" role="alert" className="text-xs font-medium text-danger">
                {errors.items.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="aid-urgency-note">
              Urgency Context <span className="font-normal text-slate">(optional)</span>
            </Label>
            <Textarea
              id="aid-urgency-note"
              placeholder="e.g., Freezing temperatures expected tonight, or heating unit currently under repair."
              className="min-h-[80px]"
              aria-invalid={Boolean(errors.urgencyNote)}
              aria-describedby={errors.urgencyNote ? "aid-urgency-note-error" : undefined}
              disabled={isSubmitting}
              {...register("urgencyNote")}
            />
            {errors.urgencyNote && (
              <p
                id="aid-urgency-note-error"
                role="alert"
                className="text-xs font-medium text-danger"
              >
                {errors.urgencyNote.message}
              </p>
            )}
          </div>

          {mapSlot && (
            <div className="space-y-2 rounded-lg border border-border bg-mist/40 p-4">
              <div className="text-sm font-semibold text-navy">Approximate Location Area</div>
              {mapSlot}
            </div>
          )}

          {uploadSlot && (
            <div className="space-y-2 rounded-lg border border-border bg-cream/60 p-4">
              <div className="text-sm font-semibold text-navy">Optional Supporting Attachment</div>
              {uploadSlot}
            </div>
          )}

          <div className="flex flex-col gap-4 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="inline-flex max-w-md items-start gap-2 text-xs leading-relaxed text-slate">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-coral" aria-hidden="true" />
              <span>
                Only your general neighborhood is shown publicly. Exact delivery details are
                protected and shared solely with an assigned volunteer after verification.
              </span>
            </p>
            <Button type="submit" size="lg" disabled={isSubmitting} className="shrink-0">
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{isSubmitting ? "Submitting..." : submitLabel}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
