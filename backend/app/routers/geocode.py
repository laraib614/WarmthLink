from fastapi import APIRouter, Depends

from app.core.auth import CurrentUser, get_current_user
from app.dependencies import get_geocode_service
from app.models.schemas import GeocodeRequest, GeocodeResponse
from app.services.geocode_service import GeocodeService

router = APIRouter(prefix="/api", tags=["geocode"])


@router.post("/geocode", response_model=GeocodeResponse)
async def geocode_location(
    payload: GeocodeRequest,
    user: CurrentUser = Depends(get_current_user),
    geocode_service: GeocodeService = Depends(get_geocode_service),
) -> GeocodeResponse:
    return await geocode_service.geocode(payload.query)
