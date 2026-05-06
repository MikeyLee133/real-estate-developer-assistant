from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    google_api_key: str
    database_url: str = "sqlite:///./permit_assistant.db"
    upload_dir: str = "uploads"
    max_upload_mb: int = 20

    class Config:
        env_file = ".env"


settings = Settings()
