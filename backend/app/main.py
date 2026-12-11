import os
from pathlib import Path
from dotenv import load_dotenv

# Ensure .env is loaded from backend directory
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(dotenv_path=BASE_DIR / ".env")
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import health_router, food_router

from app.database import Base, engine
from sqlalchemy import inspect, text
from app.models.food import Food

app = FastAPI(
    title="NutriScan AI API",
    description="Backend API for NutriScan AI food nutrition analyzer with image recognition.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Create database tables
Base.metadata.create_all(bind=engine)
# Add health_insights column to existing foods table
with engine.begin() as connection:
    columns = {
        column["name"]
        for column in inspect(engine).get_columns("foods")
    }

    if "health_insights" not in columns:
        connection.execute(
            text("ALTER TABLE foods ADD COLUMN health_insights TEXT")
        )

# Allowed CORS origins (local dev + Capacitor Android WebView + deployed origins via env)
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "https://localhost",
    "http://localhost",
    "capacitor://localhost",
    "ionic://localhost",
]

extra_origins = os.getenv("ALLOWED_ORIGINS", "")
if extra_origins:
    allowed_origins.extend(
        origin.strip().rstrip("/")
        for origin in extra_origins.split(",")
        if origin.strip()
    )

# Configure CORS so the React web and Capacitor Android frontends can connect seamlessly
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"^(https?|capacitor|ionic)://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(health_router)
app.include_router(food_router)


@app.get("/", summary="Root Endpoint")
def read_root():
    """
    Root entry point providing basic API status and interactive documentation links.
    """
    return {
        "project": "NutriScan AI",
        "status": "online",
        "message": "NutriScan AI Backend API is running.",
        "endpoints": {
            "health": "/health",
            "analyze_food": "/analyze-food",
            "docs": "/docs",
            "redoc": "/redoc"
        }
    }


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("app.main:app", host="127.0.0.1", port=port, reload=True)
