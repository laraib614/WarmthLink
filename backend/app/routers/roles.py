from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Path, status

from app.core.auth import CurrentUser, get_current_user, require_roles
from app.core.logging import get_logger
from app.db.dynamo import DynamoRepository
from app.dependencies import get_cognito_service, get_dynamo_repo
from app.models.schemas import (
    CreateRoleRequestPayload,
    MyRoleRequestResponse,
    ReviewRoleRequestPayload,
    RoleRequestItem,
    RoleRequestListResponse,
)
from app.services.cognito_service import CognitoRoleService

router = APIRouter(prefix="/api/role-requests", tags=["roles"])
logger = get_logger("warmthlink.roles")


@router.post("", response_model=RoleRequestItem, status_code=status.HTTP_201_CREATED)
def submit_role_request(
    payload: CreateRoleRequestPayload,
    user: CurrentUser = Depends(get_current_user),
    repo: DynamoRepository = Depends(get_dynamo_repo),
) -> RoleRequestItem:
    """
    Allow any signed-in user to apply for an elevated role (donor, volunteer, or admin).
    Roles are NEVER self-granted; they remain 'pending' until an admin approves them.
    """
    if payload.requestedRole in user.groups:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Your account already has {payload.requestedRole} access.",
        )

    now = datetime.now(timezone.utc).isoformat()
    email = user.email or f"{user.sub}@warmthlink.local"
    display_name = (user.name or email.split("@")[0] or "Community Member").strip()

    record = {
        "userSub": user.sub,
        "email": email,
        "name": display_name,
        "requestedRole": payload.requestedRole,
        "reason": payload.reason.strip() if payload.reason and payload.reason.strip() else None,
        "status": "pending",
        "createdAt": now,
        "reviewedAt": None,
        "reviewedBy": None,
    }
    saved = repo.upsert_role_request(record)
    logger.info(
        "Role access application submitted",
        extra={"extra_data": {"requestedRole": payload.requestedRole}},
    )
    return RoleRequestItem(**saved)


@router.get("/me", response_model=MyRoleRequestResponse)
def get_my_role_request(
    user: CurrentUser = Depends(get_current_user),
    repo: DynamoRepository = Depends(get_dynamo_repo),
) -> MyRoleRequestResponse:
    item = repo.get_role_request(user.sub)
    return MyRoleRequestResponse(item=RoleRequestItem(**item) if item else None)


@router.get("", response_model=RoleRequestListResponse)
def list_role_requests(
    _admin: CurrentUser = Depends(require_roles("admin")),
    repo: DynamoRepository = Depends(get_dynamo_repo),
) -> RoleRequestListResponse:
    items = repo.list_role_requests()
    return RoleRequestListResponse(items=[RoleRequestItem(**i) for i in items])


@router.patch("/{user_sub}", response_model=RoleRequestItem)
def review_role_request(
    payload: ReviewRoleRequestPayload,
    user_sub: str = Path(..., pattern=r"^[A-Za-z0-9_-]{1,128}$"),
    admin: CurrentUser = Depends(require_roles("admin")),
    repo: DynamoRepository = Depends(get_dynamo_repo),
    cognito: CognitoRoleService = Depends(get_cognito_service),
) -> RoleRequestItem:
    """
    Admin-only approval endpoint.
    When approved, assigns the requested Cognito User Pool Group server-side.
    """
    existing = repo.get_role_request(user_sub)
    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role application not found.",
        )

    if payload.decision == "approved":
        try:
            cognito.add_user_to_group(
                username=user_sub,
                group_name=existing["requestedRole"],
            )
        except Exception as exc:
            logger.error(
                "Failed to assign Cognito group during approval",
                extra={"extra_data": {"error": str(exc)}},
            )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Could not update account role in Cognito. Please retry.",
            ) from exc

    reviewer = admin.email or admin.name or admin.sub
    updated = repo.review_role_request(
        user_sub=user_sub,
        decision=payload.decision,
        reviewed_by=reviewer,
    )
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role application not found.",
        )

    logger.info(
        "Role access application reviewed",
        extra={
            "extra_data": {
                "requestedRole": updated["requestedRole"],
                "decision": payload.decision,
            }
        },
    )
    return RoleRequestItem(**updated)
