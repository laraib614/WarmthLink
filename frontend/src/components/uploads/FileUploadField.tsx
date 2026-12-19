import { useRef, useState, type ChangeEvent } from "react";
import { AlertCircle, CheckCircle2, FileText, Lock, Trash2, Upload } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  usePresignedUpload,
  validateUploadFile,
  type UploadedAttachment,
} from "@/hooks/usePresignedUpload";

export interface FileUploadFieldProps {
  value: UploadedAttachment | null;
  onChange: (attachment: UploadedAttachment | null) => void;
  disabled?: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FileUploadField({
  value,
  onChange,
  disabled = false,
}: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const uploadMutation = usePresignedUpload();

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset input value so re-selecting the same file after a retry triggers onChange
    event.target.value = "";
    if (!file) return;

    setLocalError(null);
    const validationError = validateUploadFile(file);
    if (validationError) {
      setLocalError(validationError);
      return;
    }

    try {
      const uploaded = await uploadMutation.mutateAsync(file);
      onChange(uploaded);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Upload failed. Please try again.");
    }
  }

  function handleRemove() {
    setLocalError(null);
    uploadMutation.reset();
    onChange(null);
  }

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div className="space-y-1">
        <Label htmlFor="secure-file-upload">Optional Supporting Document or Photo</Label>
        <p className="text-xs text-muted-foreground">
          Upload a JPG, PNG, WebP, or PDF (max 5 MB). Stored in a private S3 bucket using a
          short-lived 60-second upload link.
        </p>
      </div>

      <input
        ref={inputRef}
        id="secure-file-upload"
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
        className="sr-only"
        disabled={disabled || uploadMutation.isPending}
        onChange={(e) => void handleFileSelect(e)}
      />

      {value ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-success/30 bg-success/5 px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-navy">{value.fileName}</p>
              <p className="text-xs text-muted-foreground">
                {formatFileSize(value.sizeBytes)} · Uploaded privately
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={handleRemove}
          >
            <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
            Remove
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-start justify-between gap-3 rounded-md border border-dashed border-input bg-cream/60 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
            <FileText className="h-5 w-5 shrink-0 text-navy" aria-hidden="true" />
            <span>
              {uploadMutation.isPending
                ? "Uploading securely to private storage..."
                : "No file attached yet (optional)"}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || uploadMutation.isPending}
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            {uploadMutation.isPending ? "Uploading..." : "Choose File"}
          </Button>
        </div>
      )}

      {localError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>{localError}</AlertDescription>
        </Alert>
      )}

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="h-3.5 w-3.5 text-success" aria-hidden="true" />
        Attachments are never made public and are accessible only for NGO verification.
      </p>
    </div>
  );
}
