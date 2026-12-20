import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/apiClient";
import { envConfig } from "@/lib/env";
import type { PresignUploadResponse } from "@/types/warmthlink";

export const ALLOWED_UPLOAD_MIME_TYPES: ReadonlySet<string> = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function sanitizeFileName(rawName: string): string {
  const base = rawName.split(/[\\/]/).pop() ?? "attachment";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100);
  return cleaned || "attachment";
}

export function validateUploadFile(file: Pick<File, "name" | "type" | "size">): string | null {
  if (!ALLOWED_UPLOAD_MIME_TYPES.has(file.type)) {
    return "Unsupported file type. Upload a JPG, PNG, WebP image, or PDF document.";
  }
  if (file.size <= 0) {
    return "The selected file is empty.";
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return "File exceeds the 5 MB size limit.";
  }
  return null;
}

export interface UploadedAttachment {
  fileKey: string;
  fileName: string;
  sizeBytes: number;
  contentType: string;
}

export function usePresignedUpload() {
  return useMutation<UploadedAttachment, Error, File>({
    mutationFn: async (file) => {
      const validationError = validateUploadFile(file);
      if (validationError) {
        throw new Error(validationError);
      }

      const safeName = sanitizeFileName(file.name);

      if (envConfig.useMockApi) {
        return {
          fileKey: `mock-uploads/${Date.now()}-${safeName}`,
          fileName: safeName,
          sizeBytes: file.size,
          contentType: file.type,
        };
      }

      const presigned = await apiRequest<PresignUploadResponse>("/api/uploads/presign", {
        method: "POST",
        body: {
          filename: safeName,
          contentType: file.type,
          sizeBytes: file.size,
        },
        requireAuth: true,
      });

      // Security: verify presigned target is strictly HTTPS Amazon S3 before uploading bytes
      let parsedUploadUrl: URL;
      try {
        parsedUploadUrl = new URL(presigned.uploadUrl);
      } catch {
        throw new Error("Received an invalid upload destination.");
      }
      if (
        parsedUploadUrl.protocol !== "https:" ||
        !parsedUploadUrl.hostname.endsWith(".amazonaws.com")
      ) {
        throw new Error("Blocked upload to an unverified destination host.");
      }

      // Security: PUT directly to S3 presigned URL without attaching Cognito Authorization header
      const uploadResponse = await fetch(presigned.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type,
        },
        body: file,
      });

      if (!uploadResponse.ok) {
        throw new Error("Secure file upload failed. Please retry with a fresh upload link.");
      }

      return {
        fileKey: presigned.fileKey,
        fileName: safeName,
        sizeBytes: file.size,
        contentType: file.type,
      };
    },
  });
}
