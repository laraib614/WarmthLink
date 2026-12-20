from fastapi import Depends, HTTPException, Request, status
from pydantic import BaseModel

from app.core.config import Settings, get_settings

VALID_ROLES = {"requester", "donor", "volunteer", "admin"}


class CurrentUser(BaseModel):
    """Authenticated user identity extracted from verified JWT claims."""

    sub: str
    groups: list[str]
    email: str | None = None
    name: str | None = None


def _parse_groups(raw_groups: object) -> list[str]:
    """Normalize cognito:groups from API Gateway JWT claims into a list of valid roles."""
    if raw_groups is None:
        return []
    if isinstance(raw_groups, list):
        items = [str(g).strip() for g in raw_groups]
    elif isinstance(raw_groups, str):
        cleaned = raw_groups.strip()
        if cleaned.startswith("[") and cleaned.endswith("]"):
            cleaned = cleaned[1:-1]
        items = [part.strip().strip("'\"") for part in cleaned.replace(",", " ").split() if part.strip()]
    else:
        return []
    return [g for g in items if g in VALID_ROLES]


def get_current_user_optional(
    request: Request,
    settings: Settings = Depends(get_settings),
) -> CurrentUser | None:
    """
    Extract verified `sub` and `cognito:groups` from API Gateway HTTP API JWT authorizer claims.
    Local development header fallback is strictly gated by `ENV=local`.
    """
    aws_event = request.scope.get("aws.event") or {}
    claims = (
        aws_event.get("requestContext", {})
        .get("authorizer", {})
        .get("jwt", {})
        .get("claims")
    )

    if isinstance(claims, dict) and claims.get("sub"):
        # Zero-trust RBAC: newly registered users without an assigned Cognito group have
        # empty groups [] (browse-only + role application) until approved by Lead Admin.
        groups = _parse_groups(claims.get("cognito:groups"))
        return CurrentUser(
            sub=str(claims["sub"]),
            groups=groups,
            email=claims.get("email"),
            name=claims.get("name"),
        )

    if settings.is_local:
        dev_sub = request.headers.get("X-Dev-User-Id")
        if dev_sub:
            dev_groups_raw = request.headers.get("X-Dev-User-Groups")
            groups = _parse_groups(dev_groups_raw) if dev_groups_raw is not None else []
            return CurrentUser(
                sub=dev_sub.strip(),
                groups=groups,
                email=request.headers.get("X-Dev-User-Email"),
                name=request.headers.get("X-Dev-User-Name"),
            )

    return None


def get_current_user(
    user: CurrentUser | None = Depends(get_current_user_optional),
) -> CurrentUser:
    """Require an authenticated user."""
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )
    return user


def require_roles(*allowed_roles: str):
    """FastAPI dependency factory enforcing Cognito Group RBAC."""

    def _checker(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if not any(role in user.groups for role in allowed_roles):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )
        return user

    return _checker
