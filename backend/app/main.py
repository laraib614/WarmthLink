from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from mangum import Mangum

from app.core.config import get_settings
from app.routers import ai, geocode, health, requests, roles, uploads

settings = get_settings()

# Security: disable interactive OpenAPI/Swagger endpoints in non-local environments
app = FastAPI(
    title="WarmthLink API",
    version="1.0.0",
    description="Privacy-first community winter-relief coordination API",
    docs_url="/docs" if settings.is_local else None,
    redoc_url="/redoc" if settings.is_local else None,
    openapi_url="/openapi.json" if settings.is_local else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Dev-User-Id", "X-Dev-User-Groups"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    path = request.url.path
    if (
        path.endswith("/authorized")
        or path.startswith("/api/role-requests")
        or path.startswith("/api/uploads")
        or path.startswith("/api/ai")
    ):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
        response.headers["Pragma"] = "no-cache"
    return response


app.include_router(health.router)
app.include_router(requests.router)
app.include_router(uploads.router)
app.include_router(ai.router)
app.include_router(geocode.router)
app.include_router(roles.router)

# AWS Lambda entrypoint (lifespan="off" avoids unnecessary startup/shutdown overhead)
handler = Mangum(app, lifespan="off")
