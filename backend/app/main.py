from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from mangum import Mangum

from app.core.config import get_settings
from app.routers import ai, geocode, health, requests, roles, uploads

settings = get_settings()

app = FastAPI(
    title="WarmthLink API",
    version="1.0.0",
    description="Privacy-first community winter-relief coordination API",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Dev-User-Id", "X-Dev-User-Groups"],
)

app.include_router(health.router)
app.include_router(requests.router)
app.include_router(uploads.router)
app.include_router(ai.router)
app.include_router(geocode.router)
app.include_router(roles.router)

# AWS Lambda entrypoint (lifespan="off" avoids unnecessary startup/shutdown overhead)
handler = Mangum(app, lifespan="off")
