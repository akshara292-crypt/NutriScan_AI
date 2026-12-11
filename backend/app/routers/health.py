from fastapi import APIRouter

router = APIRouter(tags=["Health"])


@router.get("/health", summary="Health Check")
def health_check():
    """
    Health check endpoint to verify backend service availability.
    """
    return {"status": "ok"}


@router.get("/api/health", summary="API Health Check")
def api_health_check():
    """
    Alternative health check path for API routing compatibility.
    """
    return {"status": "ok"}
