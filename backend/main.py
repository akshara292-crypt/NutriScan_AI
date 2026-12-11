"""
NutriScan AI - FastAPI Application Entry Point

Allows running the application directly from the backend directory:
    uvicorn main:app --reload
or:
    python main.py
"""

import os
import sys

# Ensure current directory is on sys.path so app module is discoverable
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.main import app

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    print(f"Starting NutriScan AI backend on http://127.0.0.1:{port}")
    uvicorn.run("main:app", host="127.0.0.1", port=port, reload=True)
