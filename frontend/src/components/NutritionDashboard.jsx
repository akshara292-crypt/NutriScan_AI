import React from 'react';
import { DashboardIcon, FlameIcon, SparklesIcon } from './Icons';

export default function NutritionDashboard() {
  const mealBreakdown = [
    { name: 'Breakfast', calories: 480, items: 'Avocado toast, boiled egg, black coffee', status: 'Logged' },
    { name: 'Lunch', calories: 640, items: 'Grilled chicken salad with olive oil vinaigrette', status: 'Logged' },
    { name: 'Dinner', calories: 530, items: 'Baked salmon, roasted broccoli, sweet potato', status: 'Logged' },
    { name: 'Snacks & Drinks', calories: 190, items: 'Greek yogurt with fresh berries', status: 'Logged' },
  ];

  return (
    <section className="dashboard-section">
      <div className="section-header">
        <div className="section-title-with-icon">
          <div className="badge-icon-emerald">
            <DashboardIcon className="icon-emerald" />
          </div>
          <div>
            <h2 className="section-title">Nutrition Analytics Dashboard</h2>
            <p className="section-subtitle">Track trends, macronutrient balances, and meal distribution</p>
          </div>
        </div>
        <span className="demo-badge">DEMO DATA PLACEHOLDER</span>
      </div>

      <div className="dashboard-grid">
        {/* Macro Distribution Ratio Card */}
        <div className="dash-card">
          <h3 className="dash-card-title">Macronutrient Ratio</h3>
          <p className="dash-card-desc">Caloric breakdown by macronutrient group</p>

          <div className="macro-ratio-bar">
            <div className="ratio-segment ratio-protein" style={{ width: '25%' }} title="Protein 25%">25%</div>
            <div className="ratio-segment ratio-carbs" style={{ width: '45%' }} title="Carbohydrates 45%">45%</div>
            <div className="ratio-segment ratio-fat" style={{ width: '30%' }} title="Fat 30%">30%</div>
          </div>

          <div className="ratio-legend">
            <div className="legend-item">
              <span className="dot dot-protein" />
              <span>Protein (25%)</span>
            </div>
            <div className="legend-item">
              <span className="dot dot-carbs" />
              <span>Carbohydrates (45%)</span>
            </div>
            <div className="legend-item">
              <span className="dot dot-fat" />
              <span>Fat (30%)</span>
            </div>
          </div>

          <div className="nutrition-tip-box">
            <SparklesIcon className="tip-icon" />
            <p>
              <strong>AI Recommendation:</strong> Your protein intake is on track today! Consider staying hydrated before your afternoon workout.
            </p>
          </div>
        </div>

        {/* Meal Categories Breakdown Card */}
        <div className="dash-card">
          <h3 className="dash-card-title">Today's Meals</h3>
          <p className="dash-card-desc">Logged meals and calorie distribution</p>

          <div className="meals-list">
            {mealBreakdown.map((meal, idx) => (
              <div key={idx} className="meal-row">
                <div className="meal-info">
                  <div className="meal-name-row">
                    <span className="meal-name">{meal.name}</span>
                    <span className="meal-status-tag">{meal.status}</span>
                  </div>
                  <span className="meal-desc">{meal.items}</span>
                </div>
                <div className="meal-cal-badge">
                  <FlameIcon className="icon-tiny" />
                  <span>{meal.calories} kcal</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
