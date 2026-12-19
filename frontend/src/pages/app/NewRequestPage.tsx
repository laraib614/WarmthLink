import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, HandHeart, Lock, Sparkles } from "lucide-react";
import {
  AidRequestForm,
  type AidRequestFormValues,
} from "@/components/forms/AidRequestForm";
import { LocationPinPicker } from "@/components/map/LocationPinPicker";
import { UrgencyBadge } from "@/components/shared/UrgencyBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FileUploadField } from "@/components/uploads/FileUploadField";
import { useAiParse } from "@/hooks/useAiParse";
import { useCreateRequest } from "@/hooks/useCreateRequest";
import type { UploadedAttachment } from "@/hooks/usePresignedUpload";
import type { ApproxCoordinate } from "@/lib/privacy";
import type { AiParseResponse } from "@/types/warmthlink";

export function NewRequestPage() {
  const navigate = useNavigate();
  const aiParseMutation = useAiParse();
  const createRequestMutation = useCreateRequest();

  const [freeformText, setFreeformText] = useState("");
  const [aiDraft, setAiDraft] = useState<AiParseResponse | null>(null);
  const [prefillValues, setPrefillValues] = useState<Partial<AidRequestFormValues> | undefined>(
    undefined
  );
  const [approxCoords, setApproxCoords] = useState<ApproxCoordinate | null>({
    lat: 40.75,
    lng: -73.98,
  });
  const [attachment, setAttachment] = useState<UploadedAttachment | null>(null);
  const [exactAddress, setExactAddress] = useState("");
  const [contactNotes, setContactNotes] = useState("");
  const [addressError, setAddressError] = useState<string | null>(null);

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
    setPrefillValues({
      title: aiDraft.title,
      category: aiDraft.category,
      description: freeformText.trim(),
      items: aiDraft.items,
    });
  }

  async function handleSubmit(values: AidRequestFormValues) {
    setAddressError(null);
    const cleanedAddress = exactAddress.trim();
    if (cleanedAddress.length < 6) {
      const msg = "Please enter your delivery address so an assigned volunteer can reach you.";
      setAddressError(msg);
      throw new Error(msg);
    }

    const created = await createRequestMutation.mutateAsync({
      title: values.title,
      category: values.category,
      description: values.description,
      items: values.items,
      neighborhood: values.neighborhood,
      urgencyNote: values.urgencyNote || undefined,
      approxLat: approxCoords?.lat,
      approxLng: approxCoords?.lng,
      exactAddress: cleanedAddress,
      contactNotes: contactNotes.trim() || undefined,
      attachmentKey: attachment?.fileKey,
    });

    navigate(`/requests/${created.id}`, {
      state: { justCreated: true },
    });
  }

  const aiAssistSlot = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-navy">
          <Sparkles className="h-4 w-4 text-warning" aria-hidden="true" />
          <span>Quick-Fill Helper (Optional)</span>
        </div>
        <Badge variant="warning">Draft Only — You Review Everything</Badge>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ai-freeform-input">Tell us what you need in your own words</Label>
        <Textarea
          id="ai-freeform-input"
          value={freeformText}
          onChange={(e) => setFreeformText(e.target.value)}
          placeholder="Example: Our heater stopped working last night and we have two kids. We need warm blankets and winter coats in Northside."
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
          {aiParseMutation.isPending ? "Preparing draft..." : "Fill Form Suggestions"}
        </Button>
        <span className="text-xs text-muted-foreground">
          Nothing is submitted until you review and click Submit below.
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
              Suggested Draft — Please Review
            </p>
            <UrgencyBadge urgency={aiDraft.urgencyAdvisory} />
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
            Use These Suggestions in Form
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <div className="bg-background">
      {/* Distinct Soft-Peach Ask-for-Help Banner */}
      <section className="border-b border-border bg-peach/45">
        <div className="mx-auto max-w-4xl px-4 py-7 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-coral">
                <HandHeart className="h-4 w-4" aria-hidden="true" />
                <span>Request Assistance</span>
              </div>
              <h1 className="font-heading text-2xl font-bold text-navy sm:text-3xl">
                Ask Your Community for Help
              </h1>
              <p className="max-w-2xl text-sm text-slate">
                Fill in two quick sections below. Your exact street address stays private and is
                shared only with the verified volunteer delivering your items.
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => navigate("/browse")}>
              Cancel
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        {/* Step 1: Confidential Delivery Address */}
        <Card className="border-success/30">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-success text-xs font-bold text-white">
                  1
                </span>
                <CardTitle>Private Delivery Details</CardTitle>
              </div>
              <Badge variant="success">
                <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
                Kept Private
              </Badge>
            </div>
            <CardDescription>
              Never shown on public listings or maps. Visible only to your local coordinator and the
              volunteer assigned to deliver your request.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="req-exact-address">
                Exact Delivery Address <span className="text-danger">*</span>
              </Label>
              <Input
                id="req-exact-address"
                placeholder="Street address, apartment or unit number"
                value={exactAddress}
                onChange={(e) => {
                  setExactAddress(e.target.value);
                  if (addressError) setAddressError(null);
                }}
                aria-invalid={Boolean(addressError)}
                disabled={createRequestMutation.isPending}
              />
              {addressError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  <AlertTitle>Delivery Address Needed</AlertTitle>
                  <AlertDescription>{addressError}</AlertDescription>
                </Alert>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="req-contact-notes">
                Helpful Drop-Off Notes <span className="font-normal text-slate">(optional)</span>
              </Label>
              <Textarea
                id="req-contact-notes"
                placeholder="e.g., Ring buzzer 3B after 4 PM or leave with the building desk."
                value={contactNotes}
                onChange={(e) => setContactNotes(e.target.value)}
                disabled={createRequestMutation.isPending}
              />
            </div>
          </CardContent>
        </Card>

        {/* Step 2: Public Need Details */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 px-1">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-coral text-xs font-bold text-white">
              2
            </span>
            <h2 className="font-heading text-base font-bold text-navy">
              What You Need &amp; General Neighborhood
            </h2>
          </div>

          <AidRequestForm
            prefillValues={prefillValues}
            aiAssistSlot={aiAssistSlot}
            mapSlot={
              <LocationPinPicker
                value={approxCoords}
                onChange={(coords, displayLabel) => {
                  setApproxCoords(coords);
                  if (displayLabel) {
                    setPrefillValues((prev) => ({
                      ...prev,
                      neighborhood: prev?.neighborhood || displayLabel.slice(0, 80),
                    }));
                  }
                }}
              />
            }
            uploadSlot={
              <FileUploadField
                value={attachment}
                onChange={setAttachment}
                disabled={createRequestMutation.isPending}
              />
            }
            onSubmit={handleSubmit}
            isSubmitting={createRequestMutation.isPending}
          />
        </div>
      </div>
    </div>
  );
}
