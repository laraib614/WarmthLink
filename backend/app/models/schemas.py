from typing import Literal
from pydantic import BaseModel, Field

UserRole = Literal["requester", "donor", "volunteer", "admin"]
RequestStatus = Literal["pending", "verified", "assigned", "delivered"]
UrgencyLevel = Literal["low", "medium", "high"]
AidCategory = Literal[
    "winter_clothing",
    "food",
    "shelter",
    "medical",
    "heating",
    "other",
]


def round_approx_coord(value: float) -> float:
    """Round coordinate to 2 decimal places (~780m-1.1km precision) for location privacy."""
    return round(float(value), 2)


class DeliveryDetails(BaseModel):
    exactAddress: str
    contactNotes: str | None = None


class PublicAidRequest(BaseModel):
    id: str
    title: str
    description: str
    category: AidCategory
    items: list[str]
    status: RequestStatus
    urgencyAdvisory: UrgencyLevel
    advisory: Literal[True] = True
    neighborhood: str
    approxLat: float
    approxLng: float
    createdAt: str


class AidRequestDetail(PublicAidRequest):
    assignedVolunteerId: str | None = None
    deliveryDetails: DeliveryDetails | None = None


class PublicAidRequestListResponse(BaseModel):
    items: list[PublicAidRequest]


class CreateAidRequestPayload(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    category: AidCategory
    description: str = Field(min_length=5, max_length=2000)
    items: list[str] = Field(min_length=1, max_length=30)
    neighborhood: str = Field(min_length=2, max_length=120)
    urgencyNote: str | None = Field(default=None, max_length=300)
    urgencyAdvisory: UrgencyLevel = "medium"
    approxLat: float = Field(default=43.65, ge=-90.0, le=90.0)
    approxLng: float = Field(default=-79.38, ge=-180.0, le=180.0)
    exactAddress: str | None = Field(default=None, max_length=300)
    contactNotes: str | None = Field(default=None, max_length=500)
    attachmentKey: str | None = Field(default=None, max_length=500)


class UpdateRequestStatusPayload(BaseModel):
    status: RequestStatus
    assignedVolunteerId: str | None = Field(
        default=None,
        max_length=128,
        pattern=r"^[A-Za-z0-9_-]{1,128}$",
    )


class CreatePledgePayload(BaseModel):
    requestId: str | None = None
    message: str = Field(min_length=2, max_length=1000)
    offeredItems: list[str] = Field(min_length=1, max_length=30)
    estimatedDropoffWindow: str = Field(min_length=2, max_length=120)


class PledgeResponse(BaseModel):
    id: str
    requestId: str
    donorId: str
    message: str
    offeredItems: list[str]
    estimatedDropoffWindow: str
    createdAt: str


class CategoryStat(BaseModel):
    category: AidCategory
    count: int


class StatusStat(BaseModel):
    status: RequestStatus
    count: int


class StatsResponse(BaseModel):
    byCategory: list[CategoryStat]
    byStatus: list[StatusStat]
    totalRequests: int


class PresignUploadRequest(BaseModel):
    filename: str = Field(min_length=1, max_length=180)
    contentType: str
    sizeBytes: int = Field(ge=1, le=5242880)


class PresignUploadResponse(BaseModel):
    uploadUrl: str
    fileKey: str
    expiresIn: int


class AiParseRequest(BaseModel):
    text: str = Field(min_length=5, max_length=2000)
    languageHint: str | None = Field(default=None, max_length=32)


class AiParseResponse(BaseModel):
    title: str
    category: AidCategory
    items: list[str]
    urgencyAdvisory: UrgencyLevel
    summary: str
    detectedLanguage: str
    advisory: Literal[True] = True


class AiTranslateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    targetLanguage: str = Field(min_length=2, max_length=32)


class AiTranslateResponse(BaseModel):
    translatedText: str
    targetLanguage: str
    advisory: Literal[True] = True


class GeocodeRequest(BaseModel):
    query: str = Field(min_length=2, max_length=200)


class GeocodeResponse(BaseModel):
    approxLat: float
    approxLng: float
    displayName: str


RequestedRole = Literal["requester", "donor", "volunteer", "admin"]
RoleRequestStatus = Literal["pending", "approved", "rejected"]


class CreateRoleRequestPayload(BaseModel):
    requestedRole: RequestedRole
    reason: str | None = Field(default=None, max_length=400)


class ReviewRoleRequestPayload(BaseModel):
    decision: Literal["approved", "rejected"]


class RoleRequestItem(BaseModel):
    userSub: str
    email: str
    name: str
    requestedRole: RequestedRole
    reason: str | None = None
    status: RoleRequestStatus
    createdAt: str
    reviewedAt: str | None = None
    reviewedBy: str | None = None


class MyRoleRequestResponse(BaseModel):
    item: RoleRequestItem | None = None


class RoleRequestListResponse(BaseModel):
    items: list[RoleRequestItem]
