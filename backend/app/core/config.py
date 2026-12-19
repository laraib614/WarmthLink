from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    env: str = "local"
    aws_region: str = "us-east-1"

    dynamodb_requests_table: str = "warmthlink-aid-requests"
    dynamodb_pledges_table: str = "warmthlink-pledges"
    dynamodb_rate_limits_table: str = "warmthlink-rate-limits"
    dynamodb_endpoint_url: str | None = None
    use_in_memory_db: bool = False

    s3_uploads_bucket: str = "warmthlink-uploads-local"
    s3_presign_expires_seconds: int = 60

    cors_origins: str = "http://localhost:5173"

    groq_api_key: str | None = None
    groq_ssm_param_name: str = "/warmthlink/prod/groq-api-key"
    groq_model: str = "llama-3.1-8b-instant"
    groq_timeout_seconds: float = 12.0
    ai_daily_rate_limit: int = 20

    nominatim_user_agent: str = "WarmthLink/1.0 (community-aid-coordination)"
    nominatim_base_url: str = "https://nominatim.openstreetmap.org"

    cognito_user_pool_id: str | None = None
    cognito_client_id: str | None = None

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def is_local(self) -> bool:
        return self.env.lower() == "local"


@lru_cache
def get_settings() -> Settings:
    return Settings()
