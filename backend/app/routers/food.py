import logging
from fastapi import APIRouter, File, UploadFile, HTTPException, status
from app.schemas.food import FoodAnalysisResponse
from app.services.ai_service import AIService

from app.database import SessionLocal
from app.models.food import Food
from app.services.usda_service import USDAService
from app.services.openfood_service import OpenFoodFactsService



router = APIRouter(tags=["Food Analysis"])
logger = logging.getLogger("nutriscan.routers.food")

# Supported food image MIME types
ALLOWED_MIME_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/heic",
}


@router.post(
    "/analyze-food",
    response_model=FoodAnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyze Food Image with Gemini Vision",
    description="Upload a food image to analyze nutritional content using Google Gemini Vision AI. Returns structured nutrition estimates."
)
async def analyze_food(
    file: UploadFile = File(None, description="Uploaded food image file (JPEG, PNG, WEBP)"),
    image: UploadFile = File(None, description="Alternative field name for food image")
):
    """
    Food image analysis endpoint.
    Accepts an uploaded image file (via 'file' or 'image' form-data field).
    Sends the image bytes to Google Gemini Vision and returns structured nutritional breakdown.
    """
    target_file = file or image

    if not target_file or not target_file.filename:
        logger.warning("Rejected POST /analyze-food: No file provided in request.")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No food image file provided. Please upload an image using the 'file' or 'image' field."
        )

    # Validate image content type
    content_type = target_file.content_type or "image/jpeg"
    if content_type.lower() not in ALLOWED_MIME_TYPES and not content_type.startswith("image/"):
        logger.warning(f"Rejected POST /analyze-food: Unsupported MIME type '{content_type}' for file '{target_file.filename}'.")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Uploaded file '{target_file.filename}' is not a supported image format ({content_type}). Please upload a JPEG, PNG, or WEBP image."
        )

    # Read image contents safely
    try:
        contents = await target_file.read()
    except Exception as e:
        logger.error(f"Error reading uploaded file: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to read uploaded file: {str(e)}"
        )

    # Ensure file is not empty
    if len(contents) == 0:
        logger.warning("Rejected POST /analyze-food: Uploaded file is 0 bytes.")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded image file is empty (0 bytes)."
        )

    # Limit file size to 15MB
    if len(contents) > 15 * 1024 * 1024:
        logger.warning(f"Rejected POST /analyze-food: File exceeds 15MB limit ({len(contents)} bytes).")
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File size exceeds the 15MB limit. Please upload a smaller image."
        )

    file_size_kb = round(len(contents) / 1024, 2)
    logger.info(f"Incoming /analyze-food: '{target_file.filename}' ({file_size_kb} KB, {content_type})")

    # Process image with Gemini Vision AI Service
    result = await AIService.analyze_food_image(
        image_bytes=contents,
        filename=target_file.filename,
        file_size_kb=file_size_kb,
        content_type=content_type,
    )

    return result

@router.get("/search-food")
async def search_food(q: str):
    q = q.strip()

    if not q:
        raise HTTPException(
            status_code=400,
            detail="Please enter a food name."
        )

    db = SessionLocal()
    results = []
    errors = []

    try:
                # 1. Search local SQLite database
        foods = (
            db.query(Food)
            .filter(Food.name.ilike(q))
            .order_by(
                (Food.category == "Fruit").desc(),
                Food.id.asc()
            )
            .all()
        )

        if foods:
            food = foods[0]

            if not food.health_insights:
                ai_result = await AIService.estimate_food_nutrition(
                    food.name
                )

                if ai_result:
                    food.health_insights = ai_result.get(
                        "health_insights"
                    )
                    db.commit()

            return [
                {
                    "id": food.id,
                    "name": food.name,
                    "category": food.category,
                    "serving_size": food.serving_size,
                    "calories": food.calories,
                    "protein": food.protein,
                    "carbs": food.carbs,
                    "fat": food.fat,
                    "fiber": food.fiber,
                    "sugar": food.sugar,
                    "health_insights": food.health_insights,
                    "source": "SQLite"
                }
            ]


        # 2. Search Open Food Facts

        try:
            off_foods = await OpenFoodFactsService.search_food(q)
                # Search query words
            query_words = set(q.lower().split())

            for item in off_foods:
                product_name = item.get("product_name")

                if not product_name:
                    continue

                # Check product name relevance
                name_words = set(product_name.lower().split())
                matched_words = query_words.intersection(name_words)

                if not query_words or len(matched_words) / len(query_words) < 0.6:
                    continue

                nutrients = item.get("nutriments", {})

                results.append({
                    "id": item.get("code"),
                    "name": product_name,
                    "category": item.get("brands") or "Food",
                    "serving_size": "100g",
                    "calories": nutrients.get("energy-kcal_100g"),
                    "protein": nutrients.get("proteins_100g"),
                    "carbs": nutrients.get("carbohydrates_100g"),
                    "fat": nutrients.get("fat_100g"),
                    "fiber": nutrients.get("fiber_100g"),
                    "sugar": nutrients.get("sugars_100g"),
                    "source": "Open Food Facts"
                })

      

        except Exception as e:
            logger.warning(f"Open Food Facts search failed: {e}")
            errors.append("Open Food Facts")
                # 3. Search USDA
        try:
            online_foods = await USDAService.search_food(q)

            query_words = set(q.lower().split())

            for item in online_foods:
                name = item.get("description")

                if not name:
                    continue

                import re

                name_words = set(
                    re.sub(r"[^a-z0-9 ]", " ", name.lower()).split()
                )

                normalized_query = set(
                    re.sub(r"[^a-z0-9 ]", " ", q.lower()).split()
                )

                processed_words = {
                    "lassi", "sorbetto", "yogurt", "smoothie",
                    "bar", "bars", "juice", "ice", "cream",
                    "pulp", "jam", "sauce", "candy"
                }

                matched_words = normalized_query.intersection(name_words)

                unwanted_words = processed_words.intersection(name_words)

                if not normalized_query or matched_words != normalized_query:
                    continue

                if not unwanted_words.issubset(normalized_query):
                    continue

                
                nutrients = item.get("foodNutrients", [])

                def get_value(*names):
                    for nutrient in nutrients:
                        nutrient_name = nutrient.get(
                            "nutrientName", ""
                        ).lower()

                        if any(n.lower() in nutrient_name for n in names):
                            return nutrient.get("value")

                    return None

                calories = get_value("Energy")
                protein = get_value("Protein")
                carbs = get_value("Carbohydrate")
                fat = get_value("Total lipid")
                fiber = get_value("Fiber")
                sugar = get_value("Sugars")

                results.append({
                    "id": item.get("fdcId"),
                    "name": name,
                    "category": item.get("dataType") or "Food",
                    "serving_size": "100g",
                    "calories": calories,
                    "protein": protein,
                    "carbs": carbs,
                    "fat": fat,
                    "fiber": fiber,
                    "sugar": sugar,
                    "source": "USDA"
                })

                existing = db.query(Food).filter(
                    Food.name.ilike(name.strip())
                ).first()

                if not existing:
                    db.add(Food(
                        name=name,
                        category=item.get("dataType") or "Food",
                        serving_size="100g",
                        calories=calories,
                        protein=protein,
                        carbs=carbs,
                        fat=fat,
                        fiber=fiber,
                        sugar=sugar
                    ))

            db.commit()

        except Exception as e:
            db.rollback()
            logger.warning(f"USDA search failed: {e}")
            errors.append("USDA")
        # 4. Return results from available sources
        if results:
            unique_results = []
            seen_foods = set()

            for item in results:
                key = item.get("name", "").strip().lower()

                if key and key not in seen_foods:
                    seen_foods.add(key)
                    unique_results.append(item)

            return unique_results[:20]
            

        # 5. Gemini AI fallback
        try:
            ai_result = await AIService.estimate_food_nutrition(q)

            if ai_result:
                existing = db.query(Food).filter(
                    Food.name.ilike(ai_result["name"])
                ).first()

                if not existing:
                    db.add(Food(
                        name=ai_result["name"],
                        category=ai_result["category"],
                        serving_size=ai_result["serving_size"],
                        calories=ai_result["calories"],
                        protein=ai_result["protein"],
                        carbs=ai_result["carbs"],
                        fat=ai_result["fat"],
                        fiber=ai_result["fiber"],
                        sugar=ai_result["sugar"],
                        health_insights=ai_result.get("health_insights")
                    ))
                    db.commit()

                return [ai_result]

        except Exception as e:
            logger.exception(
                "Gemini food nutrition estimation failed: %s", e
            )



        # No result from any source
        if len(errors) == 2:
            raise HTTPException(
                status_code=502,
                detail="Food databases and AI service are temporarily unavailable."
            )

        return []

    except HTTPException as e:
        print("HTTP ERROR:", repr(e.detail))
        raise

    except Exception as e:
        db.rollback()
        logger.exception("Food search failed: %s", e)
        print("SEARCH ERROR:", repr(e))

        raise HTTPException(
            status_code=502,
            detail="Food database search failed. Please try again."
        )
        

    finally:
        db.close()





@router.get("/suggest-food")
async def suggest_food(q: str):
    query = q.strip()

    if len(query) < 2:
        return []

    db = SessionLocal()

    try:
        foods = (
            db.query(Food.name)
            .filter(Food.name.ilike(query))
            .distinct()
            .limit(8)
            .all()
        )

        return [food[0] for food in foods]

    finally:
        db.close()
