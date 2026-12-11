import React from 'react';
import { HistoryIcon, FlameIcon } from './Icons';

export default function FoodHistory() {
  const historyItems = [
    {
      id: 1,
      name: 'Mediterranean Grilled Chicken Salad',
      time: 'Today, 1:15 PM',
      calories: 460,
      macros: '42g Protein • 28g Carbs • 18g Fat',
      type: 'Scanned via Camera',
    },
    {
      id: 2,
      name: 'Steel Cut Oats with Chia Seeds & Berries',
      time: 'Today, 8:40 AM',
      calories: 310,
      macros: '12g Protein • 52g Carbs • 7g Fat',
      type: 'Manual Search',
    },
    {
      id: 3,
      name: 'Pan-Seared Salmon Fillet with Brown Rice',
      time: 'Yesterday, 8:10 PM',
      calories: 580,
      macros: '45g Protein • 44g Carbs • 22g Fat',
      type: 'Scanned via Photo',
    },
    {
      id: 4,
      name: 'Protein Smoothie with Almond Milk',
      time: 'Yesterday, 4:30 PM',
      calories: 220,
      macros: '26g Protein • 18g Carbs • 4g Fat',
      type: 'Manual Search',
    },
  ];

  return (
    <section className="history-section">
      <div className="section-header">
        <div className="section-title-with-icon">
          <div className="badge-icon-emerald">
            <HistoryIcon className="icon-emerald" />
          </div>
          <div>
            <h2 className="section-title">Food &amp; Scan History</h2>
            <p className="section-subtitle">Chronological record of analyzed meals and logged items</p>
          </div>
        </div>
        <span className="demo-badge">DEMO DATA PLACEHOLDER</span>
      </div>

      <div className="history-list">
        {historyItems.map((item) => (
          <div key={item.id} className="history-card">
            <div className="history-card-main">
              <div className="history-header-line">
                <h4 className="history-food-title">{item.name}</h4>
                <span className="history-source-badge">{item.type}</span>
              </div>
              <p className="history-macros">{item.macros}</p>
              <span className="history-time">{item.time}</span>
            </div>
            <div className="history-calories-box">
              <FlameIcon className="icon-tiny" />
              <span>{item.calories} kcal</span>
            </div>
          </div>
        ))}
      </div>
      <div className="history-footer-note">
        <p>Your meal records will be stored permanently in the local SQLite database in Step 3.</p>
      </div>
    </section>
  );
}
