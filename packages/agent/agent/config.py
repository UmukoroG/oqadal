"""Configuration settings for the agent."""

from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # API
    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = False

    # Database
    database_url: str = "postgresql://postgres:postgres@localhost:5432/accountagent"

    # OpenAI
    openai_api_key: str = Field(default="", alias="OPENAI_API_KEY")
    openai_model: str = "gpt-4-turbo-preview"
    openai_embedding_model: str = "text-embedding-3-small"

    # Agent
    max_tool_calls: int = 10
    max_context_tokens: int = 8000
    response_timeout: float = 60.0

    # Sandbox
    sandbox_timeout: float = 5.0
    sandbox_memory_limit_mb: int = 128

    # Mock data path
    mock_data_path: str = "../../mock-data"

    class Config:
        env_prefix = ""
        env_file = ".env"
        extra = "ignore"


settings = Settings()
