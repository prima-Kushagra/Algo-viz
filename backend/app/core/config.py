import os

BACKEND_PORT = int(os.getenv("BACKEND_PORT", 8000))
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")
MAX_EXEC_TIMEOUT = int(os.getenv("MAX_EXEC_TIMEOUT", 10))
MAX_CODE_SIZE = int(os.getenv("MAX_CODE_SIZE", 50_000))        # 50KB max code
MAX_OUTPUT_SIZE = int(os.getenv("MAX_OUTPUT_SIZE", 100_000))    # 100KB max stdout
MAX_TRACE_STEPS = int(os.getenv("MAX_TRACE_STEPS", 2000))      # max steps per trace
