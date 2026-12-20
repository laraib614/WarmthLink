from fastapi import APIRouter, Depends

from app.core.auth import CurrentUser, require_roles
from app.dependencies import get_geocode_service
from app.models.schemas import GeocodeRequest, GeocodeResponse
from app.services.geocode_service import GeocodeService

router = APIRouter(prefix="/api", tags=["geocode"])


@router.post("/geocode", response_model=GeocodeResponse)
async def geocode_location(
    payload: GeocodeRequest,
    _user: CurrentUser = Depends(require_roles("requester", "donor", "volunteer", "admin")),
    geocode_service: GeocodeService = Depends(get_geocode_service),
) -> GeocodeResponse:
    return await geocode_service.geocode(payload.query)
