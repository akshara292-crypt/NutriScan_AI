import React from 'react';
import { FlameIcon, DumbbellIcon, WheatIcon, DropletIcon } from './Icons';

export default function MacroCards() {
  // Sample UI placeholders clearly labeled as demo data
  const macros = [
    {
      id: 'calories',
      name: 'Calories',
      amount: '1,840',
      target: '2,200',
      unit: 'kcal',
      percent: 83,
      color: 'amber',
      icon: FlameIcon,
      subtitle: '360 kcal remaining today',
    },
    {
      id: 'protein',
      name: 'Protein',
      amount: '112',
      target: '140',
      unit: 'g',
      percent: 80,
      color: 'emerald',
      icon: DumbbellIcon,
      subtitle: '28g needed to hit target',
    },
    {
      id: 'carbs',
      name: 'Carbohydrates',
      amount: '195',
      target: '240',
      unit: 'g',
      percent: 81,
      color: 'sky',
      icon: WheatIcon,
      subtitle: '45g remaining today',
    },
    {
      id: 'fat',
      name: 'Fat',
      amount: '56',
      target: '70',
      unit: 'g',
      percent: 80,
      color: 'violet',
      icon: DropletIcon,
      subtitle: '14g remaining today',
    },
  ];

  return (
    <section className="macros-section">
      <div className="section-header">
        <div>
          <h2 className="section-title">Daily Nutrition Overview</h2>
          <p className="section-subtitle">Real-time daily macronutrient breakdown</p>
        </div>
        <span className="demo-badge" title="These numbers are placeholders until backend database sync is active">
          DEMO DATA
        </span>
      </div>

      <div className="macro-cards-grid">
        {macros.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.id} className={`macro-card macro-card-${item.color}`}>
              <div className="macro-card-top">
                <div className={`macro-icon-box bg-${item.color}`}>
                  <Icon className="macro-icon" />
                </div>
                <span className="macro-name">{item.name}</span>
              </div>

              <div className="macro-card-middle">
                <div className="macro-amount-group">
                  <span className="macro-value">{item.amount}</span>
                  <span className="macro-unit">{item.unit}</span>
                </div>
                <span className="macro-target">of {item.target} {item.unit}</span>
              </div>

              <div className="macro-progress-container">
                <div className="macro-progress-bar">
                  <div
                    className={`macro-progress-fill fill-${item.color}`}
                    style={{ width: `${Math.min(item.percent, 100)}%` }}
                  />
                </div>
                <div className="macro-progress-footer">
                  <span className="macro-progress-note">{item.subtitle}</span>
                  <span className="macro-progress-percent">{item.percent}%</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
