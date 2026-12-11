# NutriScan AI - FastAPI Backend

FastAPI backend for **NutriScan AI**, featuring CORS configuration for React frontend integration, health check endpoints, and placeholder image analysis for future AI food recognition.

---

## 📁 Folder Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI app definition & CORS configuration
│   ├── database.py          # SQLite database connection setup
│   ├── models/              # SQLAlchemy database models
│   │   ├── __init__.py
│   │   └── food_log.py      # Food scan log model
│   ├── routers/             # API route endpoints
│   │   ├── __init__.py
│   │   ├── health.py        # /health and /api/health routes
│   │   └── food.py          # /analyze-food route
│   ├── schemas/             # Pydantic validation schemas
│   │   ├── __init__.py
│   │   └── food.py          # Food analysis request & response schemas
│   └── services/            # Business & AI processing logic
│       ├── __init__.py
│       └── ai_service.py    # AI model recognition placeholder service
├── main.py                  # Root execution entry point
├── requirements.txt         # Python dependencies
├── .env.example             # Sample environment variables
└── README.md                # Backend setup and documentation
```

---

## 🚀 Step-by-Step Instructions to Run the Backend

### Step 1: Open a Terminal & Navigate to the Backend Folder
```bash
cd backend
```

### Step 2: Create and Activate a Python Virtual Environment

**On Windows (PowerShell):**
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```
*(If PowerShell restricts scripts, run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` first, or use Command Prompt: `venv\Scripts\activate.bat`)*

**On macOS / Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

### Step 3: Install Required Dependencies
```bash
pip install -r requirements.txt
```

### Step 4: Start the FastAPI Server
```bash
uvicorn main:app --reload --port 8000
```
Or directly:
```bash
python main.py
```

The server will start at:
- **API URL:** `http://127.0.0.1:8000`
- **Swagger Interactive API Docs:** `http://127.0.0.1:8000/docs`
- **ReDoc Documentation:** `http://127.0.0.1:8000/redoc`

---

## 📡 API Endpoints

### 1. Health Check
- **Method:** `GET`
- **Path:** `/health` (also available at `/api/health`)
- **Response:**
  ```json
  {
    "status": "ok"
  }
  ```

### 2. Analyze Food Image (Placeholder)
- **Method:** `POST`
- **Path:** `/analyze-food`
- **Payload:** `multipart/form-data` with `file` or `image` containing an image file (JPEG, PNG, WEBP).
- **Example cURL request:**
  ```bash
  curl -X POST "http://127.0.0.1:8000/analyze-food" -F "file=@sample_meal.jpg"
  ```
- **Response:**
  ```json
  {
    "status": "success",
    "message": "Food image received successfully. AI food recognition will be connected later.",
    "ai_status": "placeholder_mode",
    "file_details": {
      "filename": "sample_meal.jpg",
      "content_type": "image/jpeg",
      "size_kb": 142.5
    },
    "preview_nutrition": {
      "food_name": "AI Food Recognition Pending",
      "serving_size": "1 serving",
      "calories": 0.0,
      "macronutrients": {
        "calories": 0.0,
        "protein_g": 0.0,
        "carbs_g": 0.0,
        "fat_g": 0.0,
        "fiber_g": 0.0
      }
    },
    "next_steps": "AI food recognition model (Gemini / Vision CNN) will be connected here in the next step to extract real macronutrient metrics."
  }
  ```

---

## 🌐 CORS Integration
CORS is configured to allow requests from your React frontend:
- `http://localhost:5173` (Vite)
- `http://127.0.0.1:5173`
- `http://localhost:3000`
- `http://localhost:5174`
- Any local origin matching `^https?://(localhost|127\.0\.0\.1)(:\d+)?$`
