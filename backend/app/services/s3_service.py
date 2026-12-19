import re
from typing import Any
from uuid import uuid4

import boto3
from fastapi import HTTPException, status

from app.core.config import Settings, get_settings

ALLOWED_MIME_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf",
}
MAX_UPLOAD_BYTES = 5_242_880  # 5 MB


def sanitize_filename(filename: str) -> str:
    """Keep only safe filename characters."""
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", filename.strip())
    return cleaned[-100:] or "upload"


class S3Service:
    """Generates short-lived presigned PUT URLs for the private uploads bucket."""

    def __init__(self, settings: Settings | None = None, client: Any = None):
        self.settings = settings or get_settings()
        self._client = client

    @property
    def client(self) -> Any:
        if self._client is None:
            self._client = boto3.client("s3", region_name=self.settings.aws_region)
        return self._client

    def create_presigned_upload(
        self,
        user_sub: str,
        filename: str,
        content_type: str,
        size_bytes: int,
    ) -> dict[str, Any]:
        if content_type not in ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported contentType. Allowed: {sorted(ALLOWED_MIME_TYPES)}",
            )
        if size_bytes < 1 or size_bytes > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"sizeBytes must be between 1 and {MAX_UPLOAD_BYTES}",
            )

        safe_name = sanitize_filename(filename)
        file_key = f"uploads/{user_sub}/{uuid4().hex}-{safe_name}"
        expires = self.settings.s3_presign_expires_seconds

        upload_url = self.client.generate_presigned_url(
            ClientMethod="put_object",
            Params={
                "Bucket": self.settings.s3_uploads_bucket,
                "Key": file_key,
                "ContentType": content_type,
            },
            ExpiresIn=expires,
        )
        return {
            "uploadUrl": upload_url,
            "fileKey": file_key,
            "expiresIn": expires,
        }
