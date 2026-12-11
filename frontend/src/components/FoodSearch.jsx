
import React, { useState } from 'react';
import { SearchIcon, FlameIcon } from './Icons';
import { searchFoods, suggestFoods } from '../services/api';

export default function FoodSearch() {
  const [searchTerm, setSearchTerm] = useState('');
  const [foods, setFoods] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recentSearches, setRecentSearches] = useState(() => {
    return JSON.parse(localStorage.getItem('recentFoodSearches') || '[]');
  });
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchSuggestions = async (value) => {
  if (value.trim().length < 2) {
    setSuggestions([]);
    setShowSuggestions(false);
    return;
  }

  try {
    const data = await suggestFoods(value);

    setSuggestions(data);
    setShowSuggestions(data.length > 0);
  } catch (err) {
    console.error('Suggestion error:', err);
    setSuggestions([]);
    setShowSuggestions(false);
  }
};

  const searchFood = async (e) => {
    e.preventDefault();

    const query = searchTerm.trim();

    if (!query) {
      setError('Please enter a food name.');
      setFoods([]);
      return;
    }

    setLoading(true);
    setError('');
    setFoods([]);
    setSelectedItem(null);

    try {
      const data = await searchFoods(query);

      if (!Array.isArray(data)) {
        throw new Error('Invalid response from server.');
      }

      const updatedSearches = [
      query,
      ...recentSearches.filter(
        (item) => item.toLowerCase() !== query.toLowerCase()
      )
    ].slice(0, 5);

    setRecentSearches(updatedSearches);

    localStorage.setItem(
      'recentFoodSearches',
      JSON.stringify(updatedSearches)
    );

      setFoods(data);

      if (data.length === 0) {
        setError(`No food found matching "${query}".`);
      }
    } catch (err) {
      console.error('Food search error:', err);
      setError(err.message || 'Food search failed.');
    } finally {
      setLoading(false);
    }
  };

  const clearSearch = () => {
    setSearchTerm('');
    setFoods([]);
    setSelectedItem(null);
    setError('');
  };

  const displayValue = (value) =>
    value !== null && value !== undefined ? value : 'N/A';

  return (
    <section className="food-search-section">
      <div className="section-header">
        <div>
          <h2 className="section-title">Manual Food Search</h2>
          <p className="section-subtitle">
            Search food nutrition from our food database
          </p>
        </div>
        <span className="demo-badge">LIVE DATABASE</span>
      </div>

      {recentSearches.length > 0 && (
  <div className="recent-searches">
    
    <div className="recent-search-header">
  <h4>Recent Searches</h4>

  <button
    type="button"
    className="clear-history-btn"
    onClick={() => {
      setRecentSearches([]);
      localStorage.removeItem('recentFoodSearches');
    }}
  >
    Clear All
  </button>
</div>

    <div className="recent-search-list">
      {recentSearches.map((item, index) => (
        <button
          key={`${item}-${index}`}
          type="button"
          className="recent-search-item"
          onClick={() => {
            setSearchTerm(item);
            setSuggestions([]);
            setShowSuggestions(false);
          }}
        >
          🕒 {item}
        </button>
      ))}
    </div>
  </div>
)}

      <form className="search-bar-wrapper" onSubmit={searchFood}>
        <SearchIcon className="search-input-icon" />

        <input
          type="text"
          value={searchTerm}
          onChange={(e) => {
            const value = e.target.value;
            setSearchTerm(value);
            fetchSuggestions(value);
          }}
          placeholder="Search food (e.g. Banana, Mango, Apple)..."
          className="search-input"
        />

        <button
          type="submit"
          className="clear-search-btn"
          disabled={loading}
        >
          {loading ? 'Searching...' : 'Search'}
        </button>

        {searchTerm && (
          <button
            type="button"
            onClick={clearSearch}
            className="clear-search-btn"
          >
            Clear
          </button>
        )}
      </form>

    {showSuggestions && (
  <div className="suggestions-list">
    {suggestions.map((item, index) => (
      <div
        key={`${item}-${index}`}
        className="suggestion-item"
        onClick={() => {
          setSearchTerm(item);
          setSuggestions([]);
          setShowSuggestions(false);
        }}
      >
        🔍 {item}
      </div>
    ))}
  </div>
)}

      {loading && (
  <div className="search-loading">
    <div className="loading-spinner"></div>
    <h3>Searching Food...</h3>
    <p>Checking food databases and AI nutrition estimates.</p>
  </div>
)}

      {error && !loading && (
  <div className="no-results-box">
    <span style={{ fontSize: '32px' }}>🔍</span>
    <h3>No Food Found</h3>
    <p>{error}</p>
    <p>Try another food name.</p>
  </div>
)}

      <div className="search-results-grid">
        {foods.map((item, index) => (
          <div
            key={`${item.id ?? item.name}-${index}`}
            className={`search-result-card ${
              selectedItem === item ? 'card-selected' : ''
            }`}
            onClick={() =>
              setSelectedItem(selectedItem === item ? null : item)
            }
          >
            <div className="result-card-header">
              <div>
                <h4 className="food-item-name">{item.name}</h4>

                <span className="food-portion-text">
                  {item.serving_size || '100g'} •{' '}
                  <span className="cat-pill">
                    {item.category || 'Food'}
                  </span>
                </span>

                <p className="sub-note">
                  Source: {item.source || 'Food Database'}
                </p>
                {item.is_estimate && (
                  <span className="ai-estimate-badge">
                    ✨ AI Estimate
                  </span>
                )}
              </div>

              <div className="calories-pill">
                <FlameIcon className="icon-tiny" />
                <span>{displayValue(item.calories)} kcal</span>
              </div>
            </div>

            <div className="result-macro-bar">
              <div className="macro-chip macro-chip-protein">
                Protein: <strong>{displayValue(item.protein)}g</strong>
              </div>

              <div className="macro-chip macro-chip-carbs">
                Carbs: <strong>{displayValue(item.carbs)}g</strong>
              </div>

              <div className="macro-chip macro-chip-fat">
                Fat: <strong>{displayValue(item.fat)}g</strong>
              </div>

              <div className="macro-chip macro-chip-fiber">
                Fiber: <strong>{displayValue(item.fiber)}g</strong>
              </div>
              <div className="macro-chip">
                Sugar: <strong>{displayValue(item.sugar)}g</strong>
              </div>
            </div>
          </div>
        ))}
      </div>

      {selectedItem && (
        <div className="item-detail-drawer">
          <div className="item-detail-header">
            <h4>Selected: {selectedItem.name}</h4>

            <button
              onClick={() => setSelectedItem(null)}
              className="close-drawer-btn"
            >
              Close
            </button>
          </div>

          <p className="item-detail-portion">
            Serving size: {selectedItem.serving_size || '100g'}
          </p>

          <div className="item-detail-grid">
            <div className="stat-box">
              <span className="stat-label">Calories</span>
              <span className="stat-val">
                {displayValue(selectedItem.calories)} kcal
              </span>
            </div>

            <div className="stat-box">
              <span className="stat-label">Protein</span>
              <span className="stat-val">
                {displayValue(selectedItem.protein)} g
              </span>
            </div>

            <div className="stat-box">
              <span className="stat-label">Carbs</span>
              <span className="stat-val">
                {displayValue(selectedItem.carbs)} g
              </span>
            </div>

            <div className="stat-box">
              <span className="stat-label">Fat</span>
              <span className="stat-val">
                {displayValue(selectedItem.fat)} g
              </span>
            </div>

            <div className="stat-box">
              <span className="stat-label">Fiber</span>
              <span className="stat-val">
                {displayValue(selectedItem.fiber)} g
              </span>
            </div>

            <div className="stat-box">
              <span className="stat-label">Sugar</span>
              <span className="stat-val">
                {displayValue(selectedItem.sugar)} g
              </span>
            </div>
          </div>
          {selectedItem.health_insights && (
  <div className="health-insights-box">
    <h4>✨ Health Insights</h4>
    <p>{selectedItem.health_insights}</p>
  </div>
)}

          <p className="sub-note">
            Nutrition values are database estimates and may vary by food
            variety and preparation.
          </p>
        </div>
      )}
    </section>
  );
}
