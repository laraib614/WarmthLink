import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Lock, Sparkles } from "lucide-react";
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
      const msg = "Provide a private delivery address (at least 6 characters) for verified volunteers.";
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
          <span>Optional AI Request Assistant</span>
        </div>
        <Badge variant="warning">Advisory Only — Human Review Required</Badge>
      </div>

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
            Apply Draft to Form Below
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold text-navy sm:text-3xl">
            Submit a Community Aid Request
          </h1>
          <p className="text-sm text-muted-foreground">
            Share what your household or community hub needs. Only your approximate neighborhood is
            visible publicly.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => navigate("/browse")}>
          Back to Browse
        </Button>
      </div>

      {/* Private Delivery Details — kept strictly separated from public form fields */}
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
            <Label htmlFor="req-exact-address">
              Exact Delivery Address (Private) <span className="text-danger">*</span>
            </Label>
            <Input
              id="req-exact-address"
              placeholder="Street address, apartment/unit number"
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
                <AlertTitle>Private Address Required</AlertTitle>
                <AlertDescription>{addressError}</AlertDescription>
              </Alert>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="req-contact-notes">Delivery & Contact Notes (Optional, Private)</Label>
            <Textarea
              id="req-contact-notes"
              placeholder="e.g., Ring buzzer 3B after 4 PM or leave with lobby desk."
              value={contactNotes}
              onChange={(e) => setContactNotes(e.target.value)}
              disabled={createRequestMutation.isPending}
            />
          </div>
        </CardContent>
      </Card>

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
  );
}
