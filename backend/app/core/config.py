from functools import lru_cache
from typing import List

from pydantic import AnyHttpUrl
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    api_prefix: str = "/api"


    cors_allow_origins: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    # Crawling limits
    default_max_depth: int = 3
    max_allowed_depth: int = 6

    default_max_pages: int = 50
    max_allowed_pages: int = 200

    request_timeout_seconds: float = 10.0
    user_agent: str = "IntelligentUserFlowMapperBot/1.0"

    class Config:
        env_prefix = "IUFM_"


@lru_cache()
def get_settings() -> Settings:
    return Settings()

