from fastapi import APIRouter
from app.api.execute import router as execute_router
from app.api.trace import router as trace_router

router = APIRouter()
router.include_router(execute_router)
router.include_router(trace_router)
