from typing import Any

import boto3

from app.core.config import Settings, get_settings
from app.core.logging import get_logger

logger = get_logger("warmthlink.cognito")


class CognitoRoleService:
    """Least-privilege wrapper for assigning approved Cognito RBAC groups."""

    def __init__(self, settings: Settings | None = None, client: Any = None):
        self.settings = settings or get_settings()
        self._client = client

    @property
    def client(self) -> Any:
        if self._client is None:
            self._client = boto3.client("cognito-idp", region_name=self.settings.aws_region)
        return self._client

    def add_user_to_group(self, username: str, group_name: str) -> None:
        if not self.settings.cognito_user_pool_id:
            if self.settings.is_local:
                logger.info(
                    "Local mode: skipping live Cognito group assignment",
                    extra={"extra_data": {"group": group_name}},
                )
                return
            raise RuntimeError("COGNITO_USER_POOL_ID is not configured.")

        self.client.admin_add_user_to_group(
            UserPoolId=self.settings.cognito_user_pool_id,
            Username=username,
            GroupName=group_name,
        )
        logger.info(
            "Assigned Cognito group to approved user",
            extra={"extra_data": {"group": group_name}},
        )
