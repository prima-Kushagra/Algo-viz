from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "DSA Visualizer"
    backend_port: int = 8000
    frontend_origin: str = "http://localhost:3000"
    max_exec_timeout: int = 10  # seconds

    class Config:
        env_file = ".env"


settings = Settings()
