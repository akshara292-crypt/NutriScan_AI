
import httpx
import logging

logger = logging.getLogger(__name__)


class OpenFoodFactsService:

    BASE_URL = "https://world.openfoodfacts.org/api/v2/search"

    @staticmethod
    async def search_food(food_name: str):

        params = {
            "search_terms": food_name,
            "page_size": 10,
            "fields": "code,product_name,brands,nutriments",
            "sort_by": "unique_scans_n"
        }

        headers = {
            "User-Agent": "NutriScanAI/1.0"
        }

        try:
            async with httpx.AsyncClient(timeout=20) as client:
                response = await client.get(
                    OpenFoodFactsService.BASE_URL,
                    params=params,
                    headers=headers
                )

                response.raise_for_status()

                data = response.json()

                return data.get("products", [])

        except httpx.HTTPStatusError as e:
            logger.warning(
                "Open Food Facts HTTP error: %s",
                e.response.status_code
            )
            return []

        except httpx.RequestError as e:
            logger.warning(
                "Open Food Facts connection failed: %s", e
            )
            return []

        except Exception as e:
            logger.exception(
                "Open Food Facts unexpected error: %s", e
            )
            return []
