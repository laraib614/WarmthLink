import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Sparkles,
} from "lucide-react";
import { LocationPinPicker } from "@/components/map/LocationPinPicker";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { FileUploadField } from "@/components/uploads/FileUploadField";
import { useAiParse } from "@/hooks/useAiParse";
import { useCreateRequest } from "@/hooks/useCreateRequest";
import type { UploadedAttachment } from "@/hooks/usePresignedUpload";
import type { ApproxCoordinate } from "@/lib/privacy";
import type { AidCategory, AiParseResponse } from "@/types/warmthlink";

const CATEGORIES: { value: AidCategory; label: string }[] = [
  { value: "winter_clothing", label: "Winter Clothing & Blankets" },
  { value: "food", label: "Food & Pantry Essentials" },
  { value: "heating", label: "Safe Heating Support" },
  { value: "shelter", label: "Temporary Shelter" },
  { value: "medical", label: "Basic Medical & First Aid" },
  { value: "other", label: "Other Community Aid" },
];

const requestSchema = z.object({
  title: z.string().trim().min(5, "Provide a clear title (at least 5 characters).").max(120),
  category: z.enum(["winter_clothing", "food", "shelter", "medical", "heating", "other"]),
  description: z
    .string()
    .trim()
    .min(15, "Describe what is needed (at least 15 characters).")
    .max(1500),
  itemsText: z.string().trim().min(2, "List at least one needed item (comma-separated)."),
  neighborhood: z
    .string()
    .trim()
    .min(2, "Enter your general neighborhood or district (never your exact house number).")
    .max(100),
  exactAddress: z
    .string()
    .trim()
    .min(6, "Provide the private delivery address for verified volunteers.")
    .max(250),
  contactNotes: z.string().trim().max(300).optional(),
});

type IntakeFormValues = z.infer<typeof requestSchema>;

export function NewRequestPage() {
  const navigate = useNavigate();
  const aiParseMutation = useAiParse();
  const createRequestMutation = useCreateRequest();

  const [freeformText, setFreeformText] = useState("");
  const [aiDraft, setAiDraft] = useState<AiParseResponse | null>(null);
  const [approxCoords, setApproxCoords] = useState<ApproxCoordinate | null>({
    lat: 40.75,
    lng: -73.98,
  });
  const [attachment, setAttachment] = useState<UploadedAttachment | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<IntakeFormValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      title: "",
      category: "winter_clothing",
      description: "",
      itemsText: "",
      neighborhood: "",
      exactAddress: "",
      contactNotes: "",
    },
  });

  async function handleAiExtract() {
    try {
      const parsed = await aiParseMutation.mutateAsync({ text: freeformText });
      setAiDraft(parsed);
    } catch {
      // Error surfaced via aiParseMutation.error
    }
  }

  function applyAiDraftToForm() {
    if (!aiDraft) return;
    form.setValue("title", aiDraft.title, { shouldValidate: true });
    form.setValue("category", aiDraft.category, { shouldValidate: true });
    form.setValue("description", freeformText.trim(), { shouldValidate: true });
    form.setValue("itemsText", aiDraft.items.join(", "), { shouldValidate: true });
  }

  async function handleSubmit(values: IntakeFormValues) {
    setSubmitError(null);
    const items = values.itemsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (items.length === 0) {
      form.setError("itemsText", { message: "List at least one needed item." });
      return;
    }

    try {
      const created = await createRequestMutation.mutateAsync({
        title: values.title,
        category: values.category,
        description: values.description,
        items,
        neighborhood: values.neighborhood,
        approxLat: approxCoords?.lat,
        approxLng: approxCoords?.lng,
        exactAddress: values.exactAddress,
        contactNotes: values.contactNotes || undefined,
        attachmentKey: attachment?.fileKey,
      });
      navigate(`/requests/${created.id}`, {
        state: { justCreated: true },
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not submit your request. Please try again."
      );
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-bold text-navy sm:text-3xl">
          Submit a Community Aid Request
        </h1>
        <p className="text-sm text-muted-foreground">
          Share what your household or community hub needs. Only your approximate neighborhood is
          visible publicly.
        </p>
      </div>

      {/* Advisory AI Intake Assistant */}
      <Card className="border-amber/40 bg-peach/30">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-warning" aria-hidden="true" />
              <CardTitle>Optional AI Request Assistant</CardTitle>
            </div>
            <Badge variant="warning">Advisory Only — Human Review Required</Badge>
          </div>
          <CardDescription>
            Describe your situation in plain words (any language). The assistant will suggest
            structured fields that you review and edit before submitting.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ai-freeform-input">Describe your need naturally</Label>
            <Textarea
              id="ai-freeform-input"
              value={freeformText}
              onChange={(e) => setFreeformText(e.target.value)}
              placeholder="Example: Our heater broke last night and we have two young kids. We urgently need warm blankets and winter coats in Northside."
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={aiParseMutation.isPending || freeformText.trim().length < 10}
              onClick={() => void handleAiExtract()}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {aiParseMutation.isPending ? "Extracting draft..." : "Extract Advisory Draft"}
            </Button>
            <span className="text-xs text-muted-foreground">
              AI never approves, denies, or automatically submits requests.
            </span>
          </div>

          {aiParseMutation.isError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <AlertDescription>{aiParseMutation.error.message}</AlertDescription>
            </Alert>
          )}

          {aiDraft && (
            <div className="space-y-3 rounded-md border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-heading text-sm font-semibold text-navy">
                  Suggested Draft (Advisory)
                </p>
                <Badge variant={aiDraft.urgencyAdvisory === "high" ? "danger" : "warning"}>
                  Advisory Urgency: {aiDraft.urgencyAdvisory}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{aiDraft.summary}</p>
              <div className="grid gap-2 text-xs sm:grid-cols-2">
                <div>
                  <span className="font-semibold text-navy">Suggested Title:</span> {aiDraft.title}
                </div>
                <div>
                  <span className="font-semibold text-navy">Category:</span>{" "}
                  {aiDraft.category.replace("_", " ")}
                </div>
              </div>
              <Button type="button" size="sm" onClick={applyAiDraftToForm}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Apply Draft to Form Below
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Main Structured Form (designed to stay compatible with Member 3's AidRequestForm fields) */}
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6" noValidate>
        <Card>
          <CardHeader>
            <CardTitle>Public Request Details</CardTitle>
            <CardDescription>
              Visible to donors and NGO coordinators so they can offer matching supplies. Do not put
              exact apartment numbers or phone numbers in these public fields.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="req-title">Request Title</Label>
              <Input
                id="req-title"
                placeholder="e.g., Warm winter coats and blankets for family of four"
                {...form.register("title")}
              />
              {form.formState.errors.title && (
                <p className="text-xs text-danger" role="alert">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="req-category">Category</Label>
                <Select
                  value={form.watch("category")}
                  onValueChange={(val) =>
                    form.setValue("category", val as AidCategory, { shouldValidate: true })
                  }
                >
                  <SelectTrigger id="req-category">
                    <SelectValue placeholder="Choose a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="req-neighborhood">General Neighborhood / District</Label>
                <Input
                  id="req-neighborhood"
                  placeholder="e.g., Northside Community District"
                  {...form.register("neighborhood")}
                />
                {form.formState.errors.neighborhood && (
                  <p className="text-xs text-danger" role="alert">
                    {form.formState.errors.neighborhood.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="req-items">Needed Items (comma-separated)</Label>
              <Input
                id="req-items"
                placeholder="e.g., 2 adult coats, 2 child coats, 4 thermal blankets"
                {...form.register("itemsText")}
              />
              {form.formState.errors.itemsText && (
                <p className="text-xs text-danger" role="alert">
                  {form.formState.errors.itemsText.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="req-description">Description</Label>
              <Textarea
                id="req-description"
                placeholder="Share helpful details such as sizes, dietary restrictions, or timing."
                {...form.register("description")}
              />
              {form.formState.errors.description && (
                <p className="text-xs text-danger" role="alert">
                  {form.formState.errors.description.message}
                </p>
              )}
            </div>

            <LocationPinPicker
              value={approxCoords}
              onChange={(coords, displayLabel) => {
                setApproxCoords(coords);
                if (displayLabel && !form.getValues("neighborhood")) {
                  form.setValue("neighborhood", displayLabel.slice(0, 80), {
                    shouldValidate: true,
                  });
                }
              }}
            />
          </CardContent>
        </Card>

        <Card className="border-navy/20">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-success" aria-hidden="true" />
              <CardTitle>Private Delivery Information</CardTitle>
            </div>
            <CardDescription>
              Never displayed publicly or on community maps. Shared strictly with the verified
              volunteer assigned to your delivery and NGO administrators.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="req-exact-address">Exact Delivery Address (Private)</Label>
              <Input
                id="req-exact-address"
                placeholder="Street address, apartment/unit number"
                {...form.register("exactAddress")}
              />
              {form.formState.errors.exactAddress && (
                <p className="text-xs text-danger" role="alert">
                  {form.formState.errors.exactAddress.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="req-contact-notes">Delivery & Contact Notes (Optional, Private)</Label>
              <Textarea
                id="req-contact-notes"
                placeholder="e.g., Ring buzzer 3B after 4 PM or leave with lobby desk."
                {...form.register("contactNotes")}
              />
            </div>

            <Separator />

            <FileUploadField
              value={attachment}
              onChange={setAttachment}
              disabled={createRequestMutation.isPending}
            />
          </CardContent>
        </Card>

        {submitError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            <AlertTitle>Submission Failed</AlertTitle>
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate("/browse")}>
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={createRequestMutation.isPending}>
            {createRequestMutation.isPending ? "Submitting request..." : "Submit Aid Request"}
          </Button>
        </div>
      </form>
    </div>
  );
}
