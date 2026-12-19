from functools import lru_cache

from app.db.dynamo import DynamoRepository
from app.services.ai_service import AIService
from app.services.geocode_service import GeocodeService
from app.services.s3_service import S3Service


@lru_cache
def get_dynamo_repo() -> DynamoRepository:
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
