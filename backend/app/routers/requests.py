from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.auth import (
    CurrentUser,
    get_current_user,
    get_current_user_optional,
    require_roles,
)
from app.core.logging import get_logger
from app.db.dynamo import DynamoRepository
from app.dependencies import get_dynamo_repo
from app.models.schemas import (
    AidRequestDetail,
    CreateAidRequestPayload,
    CreatePledgePayload,
    DeliveryDetails,
    PledgeResponse,
    PublicAidRequest,
    PublicAidRequestListResponse,
    StatsResponse,
    UpdateRequestStatusPayload,
    round_approx_coord,
)

router = APIRouter(prefix="/api", tags=["requests"])
logger = get_logger("warmthlink.requests")


def _to_public(item: dict[str, Any]) -> PublicAidRequest:
    return PublicAidRequest(
        id=item["id"],
        title=item["title"],
        description=item["description"],
        category=item["category"],
        items=item.get("items", []),
        status=item["status"],
        urgencyAdvisory=item.get("urgencyAdvisory", "medium"),
        advisory=True,
        neighborhood=item["neighborhood"],
        approxLat=float(item["approxLat"]),
        approxLng=float(item["approxLng"]),
        createdAt=item["createdAt"],
    )


def _can_view_delivery_details(item: dict[str, Any], user: CurrentUser | None) -> bool:
    if user is None:
        return False
    if "admin" in user.groups:
        return True
    if user.sub == item.get("requesterId"):
        return True
    if item.get("assignedVolunteerId") and user.sub == item.get("assignedVolunteerId"):
        return True
    return False


def _to_detail(item: dict[str, Any], user: CurrentUser | None) -> AidRequestDetail:
    pub = _to_public(item)
    delivery: DeliveryDetails | None = None
    if _can_view_delivery_details(item, user) and item.get("exactAddress"):
        delivery = DeliveryDetails(
            exactAddress=item["exactAddress"],
            contactNotes=item.get("contactNotes"),
        )
    return AidRequestDetail(
        **pub.model_dump(),
        assignedVolunteerId=item.get("assignedVolunteerId"),
        deliveryDetails=delivery,
    )


@router.get("/requests", response_model=PublicAidRequestListResponse)
def list_requests(
    category: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    urgency: str | None = Query(default=None),
    search: str | None = Query(default=None),
    repo: DynamoRepository = Depends(get_dynamo_repo),
) -> PublicAidRequestListResponse:
    items = repo.list_requests(
        category=category,
        status=status_filter,
        urgency=urgency,
        search=search,
    )
    return PublicAidRequestListResponse(items=[_to_public(i) for i in items])


@router.get("/requests/{request_id}", response_model=AidRequestDetail)
def get_request_detail(
    request_id: str,
    user: CurrentUser | None = Depends(get_current_user_optional),
    repo: DynamoRepository = Depends(get_dynamo_repo),
) -> AidRequestDetail:
    item = repo.get_request(request_id)
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Aid request not found")
    return _to_detail(item, user)


@router.get("/requests/{request_id}/authorized", response_model=AidRequestDetail)
def get_request_detail_authorized(
    request_id: str,
    user: CurrentUser = Depends(get_current_user),
    repo: DynamoRepository = Depends(get_dynamo_repo),
) -> AidRequestDetail:
    """
    Authenticated detail endpoint protected by API Gateway's Cognito JWT Authorizer.
    Returns exact deliveryDetails strictly for admins, the requester, or the assigned volunteer.
    """
    item = repo.get_request(request_id)
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Aid request not found")
    return _to_detail(item, user)


@router.post("/requests", response_model=AidRequestDetail, status_code=status.HTTP_201_CREATED)
def create_request(
    payload: CreateAidRequestPayload,
    user: CurrentUser = Depends(require_roles("requester", "admin")),
    repo: DynamoRepository = Depends(get_dynamo_repo),
) -> AidRequestDetail:
    now = datetime.now(timezone.utc).isoformat()
    record: dict[str, Any] = {
        "id": str(uuid4()),
        "requesterId": user.sub,
        "title": payload.title,
        "category": payload.category,
        "description": payload.description,
        "items": payload.items,
        "status": "pending",
        "urgencyAdvisory": payload.urgencyAdvisory,
        "urgencyNote": payload.urgencyNote,
        "advisory": True,
        "neighborhood": payload.neighborhood,
        "approxLat": round_approx_coord(payload.approxLat),
        "approxLng": round_approx_coord(payload.approxLng),
        "exactAddress": payload.exactAddress,
        "contactNotes": payload.contactNotes,
        "attachmentKey": payload.attachmentKey,
        "createdAt": now,
        "updatedAt": now,
    }
    created = repo.create_request(record)
    logger.info("Aid request created", extra={"extra_data": {"requestId": created["id"], "category": created["category"]}})
    return _to_detail(created, user)


@router.patch("/requests/{request_id}/status", response_model=AidRequestDetail)
def update_request_status(
    request_id: str,
    payload: UpdateRequestStatusPayload,
    user: CurrentUser = Depends(require_roles("admin", "volunteer")),
    repo: DynamoRepository = Depends(get_dynamo_repo),
) -> AidRequestDetail:
    existing = repo.get_request(request_id)
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Aid request not found")

    is_admin = "admin" in user.groups
    if not is_admin:
        if existing.get("assignedVolunteerId") != user.sub:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only assigned volunteer or admin can update status")
        if payload.assignedVolunteerId is not None and payload.assignedVolunteerId != user.sub:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admin can reassign volunteer")

    updated = repo.update_request_status(
        request_id=request_id,
        new_status=payload.status,
        assigned_volunteer_id=payload.assignedVolunteerId if is_admin else None,
    )
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Aid request not found")

    logger.info("Aid request status updated", extra={"extra_data": {"requestId": request_id, "status": payload.status}})
    return _to_detail(updated, user)


@router.post("/requests/{request_id}/pledge", response_model=PledgeResponse, status_code=status.HTTP_201_CREATED)
def create_pledge(
    request_id: str,
    payload: CreatePledgePayload,
    user: CurrentUser = Depends(require_roles("donor")),
    repo: DynamoRepository = Depends(get_dynamo_repo),
) -> PledgeResponse:
    existing = repo.get_request(request_id)
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Aid request not found")

    pledge = {
        "id": str(uuid4()),
        "requestId": request_id,
        "donorId": user.sub,
        "message": payload.message,
        "offeredItems": payload.offeredItems,
        "estimatedDropoffWindow": payload.estimatedDropoffWindow,
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
    created = repo.create_pledge(pledge)
    logger.info("Pledge created", extra={"extra_data": {"pledgeId": created["id"], "requestId": request_id}})
    return PledgeResponse(**created)


@router.get("/stats", response_model=StatsResponse)
def get_stats(repo: DynamoRepository = Depends(get_dynamo_repo)) -> StatsResponse:
    stats = repo.get_stats()
    return StatsResponse(**stats)
