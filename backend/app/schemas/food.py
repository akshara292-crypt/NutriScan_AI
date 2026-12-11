from typing import List, Optional
from pydantic import BaseModel, Field


class NutritionEstimates(BaseModel):
    """
    Nutritional breakdown clearly labeled as estimates.
    Units: calories in kcal, macronutrients/micronutrients in grams.
    """
    calories: float = Field(..., description="Estimated calories in kcal")
    protein_g: float = Field(..., description="Estimated protein in grams")
    carbohydrates_g: float = Field(..., description="Estimated total carbohydrates in grams")
    fat_g: float = Field(..., description="Estimated total fat in grams")
    fiber_g: float = Field(..., description="Estimated dietary fiber in grams")
    sugar_g: float = Field(..., description="Estimated total sugar in grams")


class FileMetadata(BaseModel):
    filename: str
    content_type: Optional[str] = None
    size_kb: float


class FoodAnalysisResponse(BaseModel):
    """
    Structured response returned by POST /analyze-food.
    """
    status: str = Field(..., description="'success', 'warning', or 'error'")
    is_food: bool = Field(True, description="True if the image was identified as food or beverage")
    confidence: str = Field("medium", description="Confidence level: high, medium, low, or uncertain")
    food_name: str = Field(..., description="Recognized food or beverage name")
    serving_size: str = Field("1 serving", description="Estimated portion size")
    is_estimate: bool = Field(True, description="Always True to explicitly denote values are estimates")
    disclaimer: str = Field(
        "Nutritional values are AI visual estimates and may vary based on exact portion size, ingredients, and preparation methods.",
        description="Clear estimate disclaimer"
    )
    nutrition_estimates: Optional[NutritionEstimates] = Field(
        None, description="Detailed nutritional estimates (null if non-food item)"
    )
    detected_items: List[str] = Field(
        default_factory=list, description="Ingredients or food items detected in the image"
    )
    health_insights: Optional[str] = Field(
        None, description="Nutritional highlights and health commentary"
    )
    file_details: Optional[FileMetadata] = Field(
        None, description="Metadata of the processed image"
    )
    error_message: Optional[str] = Field(
        None, description="Error details if analysis failed"
    )
