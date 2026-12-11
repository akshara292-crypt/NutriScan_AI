"""
NutriScan AI - Optimized Gemini Vision Food Recognition Service

Optimizations:
1. Automatic image resizing & compression to 1024px max dimension (reducing payloads by ~90%).
2. Non-blocking asynchronous execution via asyncio.to_thread to avoid stalling FastAPI.
3. 25-second server-side timeout to avoid hanging requests.
4. Uses efficient gemini-1.5-flash by default.
5. Avoids repeated sequential model calls.
6. Safe, structured logging with zero API key exposure.
"""

import os
import io
import time
import base64
import json
import logging
import asyncio
from typing import Dict, Any, Optional, Tuple
from pathlib import Path
from dotenv import load_dotenv

# Ensure environment is loaded from backend/.env
BASE_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(dotenv_path=BASE_DIR / ".env")
load_dotenv()

# Configure logger
logger = logging.getLogger("nutriscan.ai_service")
if not logger.handlers:
    handler = logging.StreamHandler()
    formatter = logging.Formatter("[%(asctime)s] [%(levelname)s] [AI Service] %(message)s", "%H:%M:%S")
    handler.setFormatter(formatter)
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)

# Prompt instructing Gemini to analyze the image and return strictly valid JSON
NUTRITION_PROMPT = """You are a certified nutrition specialist and computer vision analyst.
Analyze the provided image with high precision.

Instructions:
1. Determine whether the image contains edible food, meals, snacks, or beverages.
2. If the image is NOT food (e.g. random household objects, animals, documents, people, vehicles):
   - Set "is_food": false
   - Set "confidence": "uncertain"
   - Set "food_name": "Non-food item detected"
   - Set "serving_size": "N/A"
   - Set "nutrition_estimates": null
   - Set "detected_items": list of whatever objects you see in the image
   - Set "health_insights": "The uploaded photo does not appear to contain edible food or beverages. Please upload a clear photo of your meal."

3. If the image IS food:
   - Set "is_food": true
   - Set "confidence": "high", "medium", or "low" (use "low" if blurry, partially obscured, or ambiguous)
   - Set "food_name": concise, specific name of the dish or beverage (e.g. "Grilled Salmon with Steamed Asparagus")
   - Set "serving_size": realistic estimated portion size (e.g. "1 medium plate (approx. 350g)" or "1 bowl (approx. 250ml)")
   - Set "is_estimate": true
   - Set "disclaimer": "Nutritional values are AI visual estimates based on visual appearance and standard nutritional databases. Actual values may vary depending on ingredients, cooking methods, and portion weight."
   - Set "nutrition_estimates": {
       "calories": <float, total kcal for this estimated serving>,
       "protein_g": <float, grams of protein>,
       "carbohydrates_g": <float, grams of total carbohydrates>,
       "fat_g": <float, grams of total fat>,
       "fiber_g": <float, grams of dietary fiber>,
       "sugar_g": <float, grams of total sugar>
     }
   - Set "detected_items": [<list of individual visible food components or ingredients>]
   - Set "health_insights": <1-2 sentences summarizing key nutritional highlights like protein density, dietary fiber, or glycemic balance>

Return strictly a valid JSON object matching these specifications. No markdown code blocks, no backticks, no extra text.
"""


def _clean_json_text(raw_text: str) -> str:
    """Strip markdown code fence blocks if returned by the model."""
    text = raw_text.strip()
    if text.startswith("```json"):
        text = text[7:]
    elif text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    return text.strip()


def _sanitize_error_message(error: Exception, api_key: Optional[str]) -> str:
    """Ensure raw API keys are never exposed in log or error strings."""
    msg = str(error)
    if api_key and len(api_key) > 5 and api_key in msg:
        msg = msg.replace(api_key, "[REDACTED_API_KEY]")
    return msg


def optimize_image_for_gemini(
    image_bytes: bytes,
    max_dimension: int = 1024,
    quality: int = 85
) -> Tuple[bytes, str, Tuple[int, int]]:
    """
    Optimizes and resizes image before sending to Gemini:
    - Transposes EXIF orientation.
    - Scales down large images to max_dimension (maintaining aspect ratio).
    - Converts transparent PNG/RGBA to RGB JPEG.
    - Compresses to JPEG to drastically reduce network transfer time.
    Returns (optimized_bytes, mime_type, (width, height)).
    """
    try:
        from PIL import Image, ImageOps
        with Image.open(io.BytesIO(image_bytes)) as img:
            # Auto-orient based on EXIF tag
            img = ImageOps.exif_transpose(img)
            orig_w, orig_h = img.size

            # Resize if either dimension exceeds max_dimension
            if max(orig_w, orig_h) > max_dimension:
                img.thumbnail((max_dimension, max_dimension), Image.Resampling.LANCZOS)

            # Convert RGBA/palette to standard RGB for JPEG
            if img.mode in ("RGBA", "LA", "P"):
                background = Image.new("RGB", img.size, (255, 255, 255))
                if img.mode == "P":
                    img = img.convert("RGBA")
                background.paste(img, mask=img.split()[-1])
                img = background
            elif img.mode != "RGB":
                img = img.convert("RGB")

            output_io = io.BytesIO()
            img.save(output_io, format="JPEG", quality=quality, optimize=True)
            optimized_bytes = output_io.getvalue()
            return optimized_bytes, "image/jpeg", img.size
    except Exception as e:
        logger.warning(f"PIL image optimization skipped: {e}. Using raw image bytes.")
        return image_bytes, "image/jpeg", (0, 0)


class AIService:
    @staticmethod
    def get_api_key() -> Optional[str]:
        """Fetch and validate the Gemini API key from environment."""
        key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        if not key:
            return None
        key = key.strip()
        # Reject default placeholders
        if key in ("your_gemini_api_key_here", "your_api_key_here", ""):
            return None
        return key

    
    @classmethod
    def _sync_groq_call(
        cls,
        api_key: str,
        image_bytes: bytes,
        mime_type: str,
    ) -> Dict[str, Any]:
        """Backup image analysis using Groq Vision."""

        from groq import Groq

        client = Groq(api_key=api_key)

        encoded_image = base64.b64encode(image_bytes).decode("utf-8")

        response = client.chat.completions.create(
            model="qwen/qwen3.8-27b",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": NUTRITION_PROMPT,
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{mime_type};base64,{encoded_image}"
                            },
                        },
                    ],
                }
            ],
            temperature=0.2,
            max_completion_tokens=1500,
            response_format={"type": "json_object"},
        )

        raw_text = response.choices[0].message.content

        if not raw_text:
            raise ValueError("Groq returned an empty response.")

        parsed = json.loads(_clean_json_text(raw_text))
        nutrition = parsed.get("nutrition_estimates")

        if nutrition and isinstance(nutrition, dict):
            nutrition_formatted = {
                "calories": float(nutrition.get("calories", 0) or 0),
                "protein_g": float(nutrition.get("protein_g", 0) or 0),
                "carbohydrates_g": float(nutrition.get("carbohydrates_g", 0) or 0),
                "fat_g": float(nutrition.get("fat_g", 0) or 0),
                "fiber_g": float(nutrition.get("fiber_g", 0) or 0),
                "sugar_g": float(nutrition.get("sugar_g", 0) or 0),
            }
        else:
            nutrition_formatted = None

        is_food = bool(parsed.get("is_food", True))

        return {
            "status": "success" if is_food else "warning",
            "is_food": is_food,
            "confidence": parsed.get("confidence", "medium"),
            "food_name": parsed.get("food_name", "Unknown Food Item"),
            "serving_size": parsed.get("serving_size", "1 serving"),
            "is_estimate": True,
            "disclaimer": parsed.get(
                "disclaimer",
                "Nutritional values are AI estimates and may vary.",
            ),
            "nutrition_estimates": nutrition_formatted,
            "detected_items": parsed.get("detected_items", []),
            "health_insights": parsed.get("health_insights"),
            "error_message": None,
            "source": "Groq AI Estimate",
        }




    

    @classmethod
    async def analyze_food_image(
        cls,
        image_bytes: bytes,
        filename: str,
        file_size_kb: float,
        content_type: str,
    ) -> Dict[str, Any]:
        """
        Analyze an uploaded food image using Gemini Vision with:
        - Image optimization (1024px JPEG).
        - Non-blocking thread execution.
        - Strict timeout.
        - Zero redundant API calls.
        """
        file_meta = {
            "filename": filename,
            "content_type": content_type,
            "size_kb": file_size_kb,
        }

        # 1. Validate API Key
        api_key = cls.get_api_key()
        if not api_key:
            logger.warning("Request rejected: GEMINI_API_KEY is not configured in backend/.env")
            return {
                "status": "error",
                "is_food": False,
                "confidence": "uncertain",
                "food_name": "API Key Required",
                "serving_size": "N/A",
                "is_estimate": True,
                "disclaimer": "Gemini API key is not configured.",
                "nutrition_estimates": None,
                "detected_items": [],
                "health_insights": "To enable real-time AI food recognition, please paste your Gemini API key from https://aistudio.google.com/app/apikey into backend/.env.",
                "file_details": file_meta,
                "error_message": "Gemini API key is not configured in backend/.env. Please set GEMINI_API_KEY to your actual Google AI Studio key.",
            }

        # 2. Resize and optimize image for Gemini Vision
        opt_bytes, opt_mime, new_dims = optimize_image_for_gemini(image_bytes, max_dimension=1024, quality=85)
        opt_size_kb = round(len(opt_bytes) / 1024, 2)
        logger.info(
            f"Image preprocessed: '{filename}' ({file_size_kb} KB) -> {new_dims[0]}x{new_dims[1]} ({opt_size_kb} KB, {opt_mime})"
        )

        # 3. Model & Timeout Settings
        # Use gemini-1.5-flash as the primary, fast, universally supported vision model
        model_name = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
        timeout_seconds = int(os.getenv("GEMINI_TIMEOUT_SECONDS", 25))

        logger.info(f"Dispatching image to Gemini Vision model '{model_name}' (timeout: {timeout_seconds}s)...")
        start_time = time.time()

        # 4. Execute SDK call in a separate thread to prevent blocking FastAPI event loop
        try:
            result = await asyncio.wait_for(
                asyncio.to_thread(cls._sync_gemini_call, api_key, model_name, opt_bytes, opt_mime),
                timeout=float(timeout_seconds)
            )






            elapsed = round(time.time() - start_time, 2)
            logger.info(f"Gemini analysis completed in {elapsed}s for '{filename}'")

            # Attach original file metadata
            result["file_details"] = file_meta
            return result

        except asyncio.TimeoutError:
            elapsed = round(time.time() - start_time, 2)
            logger.error(f"Gemini API request timed out after {elapsed}s for model '{model_name}'")
            return {
                "status": "error",
                "is_food": False,
                "confidence": "uncertain",
                "food_name": "Request Timed Out",
                "serving_size": "N/A",
                "is_estimate": True,
                "disclaimer": "Analysis timed out.",
                "nutrition_estimates": None,
                "detected_items": [],
                "health_insights": None,
                "file_details": file_meta,
                "error_message": f"Food analysis timed out after {timeout_seconds} seconds. Gemini took too long to respond. Please try again with a clear photo.",
            }

        except Exception as e:

                        # Try Groq backup when Gemini is unavailable
            error_text = str(e).upper()

            if any(code in error_text for code in [
                "503", "UNAVAILABLE", "429", "RESOURCE_EXHAUSTED"
            ]):
                groq_api_key = os.getenv("GROQ_API_KEY")

                if groq_api_key:
                    try:
                        logger.warning("Gemini unavailable. Trying Groq backup...")

                        groq_result = await asyncio.wait_for(
                            asyncio.to_thread(
                                cls._sync_groq_call,
                                groq_api_key.strip(),
                                opt_bytes,
                                opt_mime,
                            ),
                            timeout=60.0,
                        )

                        groq_result["file_details"] = file_meta
                        logger.info("Groq backup analysis completed successfully.")
                        return groq_result

                    except Exception as groq_error:
                        logger.error(f"Groq backup failed: {groq_error}")



            elapsed = round(time.time() - start_time, 2)
            clean_err = _sanitize_error_message(e, api_key)
            logger.error(f"Gemini API error after {elapsed}s: {clean_err}")

            # Friendly user translations
            if "API_KEY_INVALID" in clean_err or ("400" in clean_err and "key" in clean_err.lower()):
                user_msg = "The configured Gemini API key is invalid. Please check your key at https://aistudio.google.com/app/apikey."
            elif "RESOURCE_EXHAUSTED" in clean_err or "429" in clean_err:
                user_msg = "Gemini API rate limit or quota exceeded. Please wait a moment and try again."
            elif "503" in clean_err or "UNAVAILABLE" in clean_err:
                user_msg = "Gemini is temporarily unavailable due to high demand. Please wait a moment and try again."
            elif "google-genai" in clean_err and "not installed" in clean_err:
                user_msg = "google-genai package is not installed. Run: pip install google-genai pillow"
            else:
                user_msg = f"Gemini API Error: {clean_err}"

            return {
                "status": "error",
                "is_food": False,
                "confidence": "uncertain",
                "food_name": "Analysis Error",
                "serving_size": "N/A",
                "is_estimate": True,
                "disclaimer": "Analysis could not be completed.",
                "nutrition_estimates": None,
                "detected_items": [],
                "health_insights": None,
                "file_details": file_meta,
                "error_message": user_msg,
            }


    @classmethod
    async def estimate_food_nutrition(cls, food_name: str):
        """Estimate nutrition for a food name using Gemini AI."""

        api_key = cls.get_api_key()

        if not api_key:
            logger.warning("Gemini API key is missing.")
            return None

        model_name = os.getenv(
            "GEMINI_MODEL",
            "gemini-3.5-flash-lite"
        )

        timeout_seconds = int(
            os.getenv("GEMINI_TIMEOUT_SECONDS", 25)
        )

        try:
            result = await asyncio.wait_for(
                asyncio.to_thread(
                    cls._sync_gemini_text_call,
                    api_key,
                    model_name,
                    food_name
                ),
                timeout=float(timeout_seconds)
            )

            return result

        except Exception as e:
            logger.warning(
                f"Gemini food search failed: "
                f"{_sanitize_error_message(e, api_key)}"
            )
            return None

    @classmethod
    def _sync_gemini_text_call(
        cls,
        api_key: str,
        model_name: str,
        food_name: str
    ) -> Dict[str, Any]:
        """Generate nutrition estimates from a food name."""

        prompt = f"""
        You are a food nutrition estimation assistant.

        Food name: {food_name}

        Identify this food and estimate its nutrition per 100 grams.

        If it is a dish, use a typical prepared version.
        If it is a beverage, use 100 ml as the reference serving.
        If the food name is ambiguous, use the most common interpretation.

        Return only valid JSON:
        {{
            "is_food": true,
            "food_name": "Food name",
            "category": "Food category",
            "serving_size": "100g",
            "calories": 0,
            "protein": 0,
            "carbs": 0,
            "fat": 0,
            "fiber": 0,
            "sugar": 0,
            "health_insights": "Short nutrition information"
        }}

        Use realistic estimates. Do not invent exact database values.
        If the input is not an edible food or beverage, set is_food to false.
        """

        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=api_key)

            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.2
                )
            )

            raw_text = response.text

        except ImportError:
            import google.generativeai as legacy_genai

            legacy_genai.configure(api_key=api_key)

            model = legacy_genai.GenerativeModel(model_name)

            response = model.generate_content(prompt)

            raw_text = response.text

        if not raw_text:
            raise ValueError("Gemini returned an empty response.")

        data = json.loads(_clean_json_text(raw_text))

        if not data.get("is_food", False):
            return None

        def safe_number(value):
            try:
                number = float(value)
                if not (0 <= number <= 100000):
                    return None
                return number
            except (TypeError, ValueError):
                return None

        return {
            "id": None,
            "name": data.get("food_name") or food_name,
            "category": data.get("category") or "Food",
            "serving_size": data.get("serving_size") or "100g",
            "calories": safe_number(data.get("calories")),
            "protein": safe_number(data.get("protein")),
            "carbs": safe_number(data.get("carbs")),
            "fat": safe_number(data.get("fat")),
            "fiber": safe_number(data.get("fiber")),
            "sugar": safe_number(data.get("sugar")),
            "source": "Gemini AI Estimate",
            "health_insights": data.get("health_insights"),
            "is_estimate": True
        }
        



    @classmethod
    def _sync_gemini_call(
        cls,
        api_key: str,
        model_name: str,
        image_bytes: bytes,
        mime_type: str,
    ) -> Dict[str, Any]:
        """
        Synchronous worker called inside asyncio.to_thread.
        Attempts official google-genai SDK first, falls back to google-generativeai if installed.
        """
        raw_text = None

        # Check official google-genai SDK
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=api_key)

            for attempt in range(3):
                try:
                    response = client.models.generate_content(
                        model=model_name,
                        contents=[
                            types.Part.from_bytes(
                                data=image_bytes,
                                mime_type=mime_type
                            ),
                            NUTRITION_PROMPT,
                        ],
                        config=types.GenerateContentConfig(
                            response_mime_type="application/json",
                            temperature=0.2,
                        ),
                    )
                    break

                except Exception as e:
                    error_text = str(e).upper()

                    if attempt == 2 or not any(
                        code in error_text
                        for code in ["503", "UNAVAILABLE", "429", "RESOURCE_EXHAUSTED"]
                    ):
                        raise

                    wait_seconds = 2 ** (attempt + 1)
                    logger.warning(
                        f"Gemini temporary error. Retry {attempt + 1}/2 "
                        f"after {wait_seconds} seconds."
                    )
                    time.sleep(wait_seconds)







            if response and response.text:
                raw_text = response.text
        except ImportError:
            # Fallback to legacy google-generativeai
            try:
                import google.generativeai as legacy_genai
                legacy_genai.configure(api_key=api_key)
                model = legacy_genai.GenerativeModel(model_name)
                image_part = {"mime_type": mime_type, "data": image_bytes}
                response = model.generate_content([image_part, NUTRITION_PROMPT])
                if response and response.text:
                    raw_text = response.text
            except ImportError:
                raise ImportError("Neither 'google-genai' nor 'google-generativeai' is installed.")

        if not raw_text:
            raise ValueError("Gemini returned an empty response.")

        cleaned_json = _clean_json_text(raw_text)
        parsed = json.loads(cleaned_json)

        # Parse nutrition estimates
        nutrition = parsed.get("nutrition_estimates")
        if nutrition and isinstance(nutrition, dict):
            nutrition_formatted = {
                "calories": float(nutrition.get("calories", 0.0) or 0.0),
                "protein_g": float(nutrition.get("protein_g", 0.0) or 0.0),
                "carbohydrates_g": float(nutrition.get("carbohydrates_g", 0.0) or 0.0),
                "fat_g": float(nutrition.get("fat_g", 0.0) or 0.0),
                "fiber_g": float(nutrition.get("fiber_g", 0.0) or 0.0),
                "sugar_g": float(nutrition.get("sugar_g", 0.0) or 0.0),
            }
        else:
            nutrition_formatted = None

        is_food = bool(parsed.get("is_food", True))

        return {
            "status": "success" if is_food else "warning",
            "is_food": is_food,
            "confidence": parsed.get("confidence", "medium"),
            "food_name": parsed.get("food_name", "Unknown Food Item"),
            "serving_size": parsed.get("serving_size", "1 serving"),
            "is_estimate": True,
            "disclaimer": parsed.get(
                "disclaimer",
                "Nutritional values are AI visual estimates and may vary based on exact portion size and preparation.",
            ),
            "nutrition_estimates": nutrition_formatted,
            "detected_items": parsed.get("detected_items", []),
            "health_insights": parsed.get("health_insights"),
            "error_message": None,
        }
