from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import CurrentUser, require_roles
from app.core.config import Settings, get_settings
from app.db.dynamo import DynamoRepository
from app.dependencies import get_ai_service, get_dynamo_repo
from app.models.schemas import (
    AiParseRequest,
    AiParseResponse,
    AiTranslateRequest,
    AiTranslateResponse,
)
from app.services.ai_service import AIService

router = APIRouter(prefix="/api/ai", tags=["ai"])


def _enforce_ai_rate_limit(user: CurrentUser, repo: DynamoRepository, settings: Settings) -> None:
    allowed = repo.check_and_increment_rate_limit(user.sub, settings.ai_daily_rate_limit)
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Daily AI assistance limit reached. Please try again tomorrow.",
        )


@router.post("/parse", response_model=AiParseResponse)
async def ai_parse_request(
    payload: AiParseRequest,
    user: CurrentUser = Depends(require_roles("requester", "donor", "volunteer", "admin")),
    repo: DynamoRepository = Depends(get_dynamo_repo),
    ai_service: AIService = Depends(get_ai_service),
    settings: Settings = Depends(get_settings),
) -> AiParseResponse:
    _enforce_ai_rate_limit(user, repo, settings)
    return await ai_service.parse_request(payload.text, payload.languageHint)


@router.post("/translate", response_model=AiTranslateResponse)
async def ai_translate_text(
    payload: AiTranslateRequest,
    user: CurrentUser = Depends(require_roles("requester", "donor", "volunteer", "admin")),
    repo: DynamoRepository = Depends(get_dynamo_repo),
    ai_service: AIService = Depends(get_ai_service),
    settings: Settings = Depends(get_settings),
) -> AiTranslateResponse:
    _enforce_ai_rate_limit(user, repo, settings)
    return await ai_service.translate_text(payload.text, payload.targetLanguage)
