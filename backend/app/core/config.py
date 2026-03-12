import os

BACKEND_PORT = int(os.getenv("BACKEND_PORT", 8000))
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")
MAX_EXEC_TIMEOUT = int(os.getenv("MAX_EXEC_TIMEOUT", 10))
