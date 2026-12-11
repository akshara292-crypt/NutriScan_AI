/**
 * NutriScan AI - Backend API Client
 * Reads VITE_API_URL from environment variables for cloud HTTPS deployment,
 * with http://127.0.0.1:8000 fallback for local development.
 */

const rawBaseUrl = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
const API_BASE_URL = rawBaseUrl.trim().replace(/\/+$/, '');

/**
 * GET /health - Checks backend availability with configurable timeout
 * Returns: { success: boolean, data?: { status: "ok" }, error?: string }
 */
export async function checkBackendHealth(timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (!response.ok) {
      throw new Error(`Health check returned status ${response.status}`);
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    clearTimeout(timer);
    return {
      success: false,
      error:
        error.name === 'AbortError'
          ? 'Backend health check timed out'
          : error.message || 'Cannot reach FastAPI backend at ' + API_BASE_URL,
    };
  }
}

/**
 * POST /analyze-food - Uploads food image via multipart/form-data
 * Parameter: file (File or Blob)
 * FormData key: "file"
 */
export async function uploadFoodImage(file, timeoutMs = 60000) {
  if (!file) {
    throw new Error('No image file selected.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/analyze-food`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (!response.ok) {
      let errorMsg = `Server error (${response.status})`;
      try {
        const errData = await response.json();
        if (errData && errData.detail) {
          errorMsg = errData.detail;
        }
      } catch (_) {
        // Fallback to HTTP error
      }
      throw new Error(errorMsg);
    }

    return await response.json();
  } catch (error) {
    clearTimeout(timer);
    if (error.name === 'AbortError') {
      throw new Error(
        `Request timed out after ${Math.round(timeoutMs / 1000)} seconds. The server or AI service took too long to respond. Please try again with a clear photo.`
      );
    }
    throw error;
  }
}

/**
 * GET /search-food - Searches local DB, Open Food Facts, USDA, and Gemini AI fallback
 */
export async function searchFoods(query, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(
      `${API_BASE_URL}/search-food?q=${encodeURIComponent(query)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (!response.ok) {
      let errorMsg = `Search failed: ${response.status}`;
      try {
        const errData = await response.json();
        if (errData?.detail) errorMsg = errData.detail;
      } catch (_) {
        // Fallback to HTTP status
      }
      throw new Error(errorMsg);
    }

    return await response.json();
  } catch (error) {
    clearTimeout(timer);
    if (error.name === 'AbortError') {
      throw new Error('Food search timed out. Please check your connection and try again.');
    }
    throw error;
  }
}

/**
 * GET /suggest-food - Autocomplete food suggestions from backend database
 */
export async function suggestFoods(query, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(
      `${API_BASE_URL}/suggest-food?q=${encodeURIComponent(query)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (!response.ok) {
      throw new Error('Suggestion request failed');
    }

    return await response.json();
  } catch (error) {
    clearTimeout(timer);
    throw error;
  }
}

export { API_BASE_URL };
