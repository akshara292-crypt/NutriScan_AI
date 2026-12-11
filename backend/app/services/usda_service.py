
import os
import httpx

USDA_API_KEY = os.getenv("USDA_API_KEY")

USDA_SEARCH_URL = "https://api.nal.usda.gov/fdc/v1/foods/search"


class USDAService:

    @staticmethod
    async def search_food(food_name: str):

        if not USDA_API_KEY:
            raise ValueError("USDA API key is missing.")

        params = {
            "api_key": USDA_API_KEY,
            "query": food_name,
            "pageSize": 10
        }

        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.get(
                USDA_SEARCH_URL,
                params=params
            )

            response.raise_for_status()

            data = response.json()

        return data.get("foods", [])
