from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    # Validates that the input is a structurally correct PostgreSQL URL
    DATABASE_HOSTNAME: str
    DATABASE_PORT: str
    DATABASE_NAME: str
    DATABASE_USERNAME: str
    DATABASE_PASSWORD: str
    SECRET_KEY: str
    ALGORITHM: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int
    REFRESH_TOKEN_EXPIRE_MINUTES: int
    # Base URL used when constructing publicly-accessible certificate/QR URLs
    CERT_BASE_URL: str = ""
    # Local folder name for generated QR code images (changeable for cloud storage)
    CERT_QR_FOLDER: str = "codes"

    # Tells Pydantic to read directly from your .env file
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()

