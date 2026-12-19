import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, HeartHandshake, MapPin, Plus, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCreatePledge } from "@/hooks/useCreatePledge";
import type { PublicAidRequest } from "@/types/warmthlink";
import { CategoryChip } from "@/components/shared/CategoryChip";

export const pledgeFormSchema = z.object({
  offeredItems: z
    .array(z.string().trim().min(1, "Item cannot be empty."))
    .min(1, "Please list at least one item or type of support you can offer.")
    .max(15, "You can list up to 15 offered items."),
  estimatedDropoffWindow: z
    .string()
    .trim()
    .min(3, "Please provide an estimated drop-off or pickup window.")
    .max(120, "Drop-off window must be 120 characters or fewer."),
  message: z
    .string()
    .trim()
    .min(5, "Please add a short note for the coordinator (at least 5 characters).")
    .max(600, "Message must be 600 characters or fewer."),
});

export type PledgeFormValues = z.infer<typeof pledgeFormSchema>;

export interface PledgeFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: PublicAidRequest | null;
  onSubmit?: (values: PledgeFormValues & { requestId: string }) => Promise<void>;
  isSubmitting?: boolean;
}

function parseItemInput(raw: string): string[] {
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function PledgeFormModal({
  open,
  onOpenChange,
  request,
  onSubmit,
  isSubmitting: externalSubmitting,
}: PledgeFormModalProps) {
  const createPledge = useCreatePledge();
  const [itemDraft, setItemDraft] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const isSubmitting = externalSubmitting ?? createPledge.isPending;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<PledgeFormValues>({
    resolver: zodResolver(pledgeFormSchema),
    defaultValues: {
      offeredItems: [],
      estimatedDropoffWindow: "",
      message: "",
    },
  });

  const currentItems = watch("offeredItems");

  useEffect(() => {
    if (open) {
      setSubmitError(null);
      setSubmittedSuccess(false);
      setItemDraft("");
      reset({
        offeredItems: [],
        estimatedDropoffWindow: "",
        message: "",
      });
    }
  }, [open, request?.id, reset]);

  const handleAddItems = () => {
    const parsed = parseItemInput(itemDraft);
    if (parsed.length === 0) return;
    const merged = Array.from(new Set([...currentItems, ...parsed])).slice(0, 15);
    setValue("offeredItems", merged, { shouldValidate: true, shouldDirty: true });
    setItemDraft("");
  };

  const handleQuickAdd = (item: string) => {
    if (currentItems.includes(item) || currentItems.length >= 15) return;
    setValue("offeredItems", [...currentItems, item], { shouldValidate: true, shouldDirty: true });
  };

  const handleRemoveItem = (indexToRemove: number) => {
    setValue(
      "offeredItems",
      currentItems.filter((_, idx) => idx !== indexToRemove),
      { shouldValidate: true, shouldDirty: true }
    );
  };

  const onValidSubmit = async (values: PledgeFormValues) => {
    if (!request) return;
    setSubmitError(null);
    try {
      const pendingItems = parseItemInput(itemDraft);
      const finalItems =
        pendingItems.length > 0
          ? Array.from(new Set([...values.offeredItems, ...pendingItems])).slice(0, 15)
          : values.offeredItems;

      const payload = {
        requestId: request.id,
        offeredItems: finalItems,
        estimatedDropoffWindow: values.estimatedDropoffWindow,
        message: values.message,
      };

      if (onSubmit) {
        await onSubmit(payload);
      } else {
        await createPledge.mutateAsync(payload);
      }
      setSubmittedSuccess(true);
      setItemDraft("");
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not submit your pledge. Please try again."
      );
    }
  };

  return (
    <Dialog open={open && request !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto bg-card">
        {request && (
          <>
            <DialogHeader className="space-y-2 pr-6">
              <div className="flex flex-wrap items-center gap-2">
                <CategoryChip category={request.category} />
                <span className="inline-flex items-center gap-1 text-xs text-slate">
                  <MapPin className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                  {request.neighborhood} (approx. area)
                </span>
              </div>
              <DialogTitle className="text-lg font-bold text-navy">
                Pledge Support for This Request
              </DialogTitle>
              <DialogDescription className="text-slate">
                Offering items for <strong className="text-navy">{request.title}</strong>. A
                coordinator will confirm handoff details securely.
              </DialogDescription>
            </DialogHeader>

            {submittedSuccess ? (
              <div className="space-y-4 py-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-heading text-base font-semibold text-navy">
                    Thank you — pledge recorded
                  </h4>
                  <p className="text-sm text-slate">
                    Your offer of support has been submitted for coordinator review. No personal
                    addresses were shared publicly.
                  </p>
                </div>
                <DialogFooter className="sm:justify-center">
                  <Button type="button" onClick={() => onOpenChange(false)}>
                    Done
                  </Button>
                </DialogFooter>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onValidSubmit)} noValidate className="space-y-4">
                {submitError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    <AlertDescription>{submitError}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="pledge-item-input">
                    Offered Items <span className="text-danger">*</span>
                  </Label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      id="pledge-item-input"
                      value={itemDraft}
                      onChange={(e) => setItemDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddItems();
                        }
                      }}
                      placeholder="e.g., 2 warm blankets, 1 winter coat"
                      aria-invalid={Boolean(errors.offeredItems)}
                      aria-describedby={errors.offeredItems ? "pledge-items-error" : undefined}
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
                      <span>Add</span>
                    </Button>
                  </div>

                  {request.items.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-xs text-slate">Quick add from request:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {request.items.map((item, idx) => {
                          const selected = currentItems.includes(item);
                          return (
                            <button
                              key={`${request.id}-quick-${idx}`}
                              type="button"
                              onClick={() => handleQuickAdd(item)}
                              disabled={selected || isSubmitting}
                              className="rounded-md border border-border bg-cream px-2 py-0.5 text-xs font-medium text-navy transition-colors hover:border-coral hover:bg-peach disabled:opacity-45 cursor-pointer disabled:cursor-default"
                            >
                              + {item}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {currentItems.length > 0 && (
                    <ul className="flex flex-wrap gap-1.5 pt-1" aria-label="Items you are offering">
                      {currentItems.map((item, idx) => (
                        <li
                          key={`offered-${idx}`}
                          className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/10 py-0.5 pl-2.5 pr-1.5 text-xs font-medium text-success"
                        >
                          <span>{item}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            disabled={isSubmitting}
                            aria-label={`Remove ${item}`}
                            className="rounded-full p-0.5 transition-colors hover:bg-card hover:text-danger cursor-pointer"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {errors.offeredItems && (
                    <p
                      id="pledge-items-error"
                      role="alert"
                      className="text-xs font-medium text-danger"
                    >
                      {errors.offeredItems.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pledge-window">
                    Estimated Drop-off Window <span className="text-danger">*</span>
                  </Label>
                  <Input
                    id="pledge-window"
                    placeholder="e.g., Tomorrow 10:00 AM – 1:00 PM"
                    aria-invalid={Boolean(errors.estimatedDropoffWindow)}
                    aria-describedby={
                      errors.estimatedDropoffWindow ? "pledge-window-error" : undefined
                    }
                    disabled={isSubmitting}
                    {...register("estimatedDropoffWindow")}
                  />
                  {errors.estimatedDropoffWindow && (
                    <p
                      id="pledge-window-error"
                      role="alert"
                      className="text-xs font-medium text-danger"
                    >
                      {errors.estimatedDropoffWindow.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pledge-message">
                    Message to Coordinator <span className="text-danger">*</span>
                  </Label>
                  <Textarea
                    id="pledge-message"
                    placeholder="Share item condition, sizes, or coordination notes..."
                    className="min-h-[88px]"
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? "pledge-message-error" : undefined}
                    disabled={isSubmitting}
                    {...register("message")}
                  />
                  {errors.message && (
                    <p
                      id="pledge-message-error"
                      role="alert"
                      className="text-xs font-medium text-danger"
                    >
                      {errors.message.message}
                    </p>
                  )}
                </div>

                <DialogFooter className="gap-2 pt-2 sm:space-x-0">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                    <span>{isSubmitting ? "Submitting..." : "Submit Pledge"}</span>
                  </Button>
                </DialogFooter>
              </form>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
