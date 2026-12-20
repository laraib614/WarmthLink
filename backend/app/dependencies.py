from functools import lru_cache

from app.core.config import get_settings
from app.db.dynamo import DynamoRepository
from app.db.memory import InMemoryRepository
from app.services.ai_service import AIService
from app.services.cognito_service import CognitoRoleService
from app.services.geocode_service import GeocodeService
from app.services.s3_service import S3Service


@lru_cache
def get_dynamo_repo() -> DynamoRepository | InMemoryRepository:
    settings = get_settings()
    if settings.is_local and settings.use_in_memory_db:
        return InMemoryRepository()
    return DynamoRepository()


@lru_cache
def get_s3_service() -> S3Service:
    return S3Service()


@lru_cache
def get_ai_service() -> AIService:
    return AIService()


@lru_cache
def get_geocode_service() -> GeocodeService:
    return GeocodeService()


@lru_cache
def get_cognito_service() -> CognitoRoleService:
    return CognitoRoleService()
