from fastapi import APIRouter, Depends

from app.core.auth import CurrentUser, require_roles
from app.dependencies import get_s3_service
from app.models.schemas import PresignUploadRequest, PresignUploadResponse
from app.services.s3_service import S3Service

router = APIRouter(prefix="/api/uploads", tags=["uploads"])


@router.post("/presign", response_model=PresignUploadResponse)
def presign_upload(
    payload: PresignUploadRequest,
    user: CurrentUser = Depends(require_roles("requester", "admin")),
    s3_service: S3Service = Depends(get_s3_service),
) -> PresignUploadResponse:
    result = s3_service.create_presigned_upload(
        user_sub=user.sub,
        filename=payload.filename,
        content_type=payload.contentType,
        size_bytes=payload.sizeBytes,
    )
    return PresignUploadResponse(**result)
