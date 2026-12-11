
import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import Navbar from './components/Navbar';
import MacroCards from './components/MacroCards';
import FoodScanner from './components/FoodScanner';
import FoodSearch from './components/FoodSearch';
import AIChat from './components/AIChat';
import NutritionDashboard from './components/NutritionDashboard';
import FoodHistory from './components/FoodHistory';
import {
  ScanIcon,
  SparklesIcon,
  LeafIcon,
  ChatIcon,
  DashboardIcon,
  HistoryIcon,
} from './components/Icons';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: Style.Light }).catch(() => {});
      StatusBar.setBackgroundColor({ color: '#ffffff' }).catch(() => {});
      SplashScreen.hide().catch(() => {});
    }
  }, []);

  const mobileTabs = [
    { id: 'home', label: 'Home', icon: LeafIcon },
    { id: 'scanner', label: 'Scan', icon: ScanIcon },
    { id: 'chat', label: 'Chat', icon: ChatIcon },
    { id: 'dashboard', label: 'Stats', icon: DashboardIcon },
    { id: 'history', label: 'History', icon: HistoryIcon },
  ];

  const handleTabSelect = (tabId) => {
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToScanner = () => {
    setActiveTab('home');
    setTimeout(() => {
      const scannerEl = document.getElementById('food-scanner-section');
      if (scannerEl) {
        scannerEl.scrollIntoView({ behavior: 'smooth' });
      }
    }, 50);
  };

  return (
    <div className="app-root">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="main-content-wrapper">
        {activeTab === 'home' && (
          <div className="tab-view-container">
            <section className="hero-section">
              <div className="hero-content">
                <img
                  src="/nutriscan-logo.png"
                  alt="NutriScan AI Logo"
                  className="hero-logo"
                />

                

                <div className="hero-pill">
                  <span>Next-Gen Smart Nutrition</span>
                </div>

                <h1 className="hero-headline">
                  Understand What You Eat, <br />
                  <span className="text-gradient">Supercharge Your Health.</span>
                </h1>

                <p className="hero-subtext">
                  Snap a photo of your plate, search nutritional data instantly,
                  or chat with AI to track calories and macros.
                </p>

                <div className="hero-buttons">
                  <button onClick={scrollToScanner} className="hero-primary-btn">
                    <ScanIcon className="btn-icon" />
                    <span>Scan Food Now</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('chat')}
                    className="hero-secondary-btn"
                  >
                    <SparklesIcon className="btn-icon" />
                    <span>Try AI Chat</span>
                  </button>
                </div>
              </div>
            </section>

            <MacroCards />
            <FoodScanner />
            <FoodSearch />
            <AIChat />
          </div>
        )}

        {activeTab === 'scanner' && (
          <div className="tab-view-container">
            <FoodScanner />
            <MacroCards />
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="tab-view-container">
            <AIChat />
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="tab-view-container">
            <MacroCards />
            <NutritionDashboard />
          </div>
        )}

        {activeTab === 'history' && (
          <div className="tab-view-container">
            <FoodHistory />
          </div>
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-content">
          <div className="footer-left">
            <div className="footer-brand">
              <img
                src="/nutriscan-logo.png"
                alt="NutriScan AI"
                className="footer-logo"
              />
              <span>NutriScan AI</span>
            </div>
            <p className="footer-tagline">Scan • Learn • Eat</p>
          </div>

          <div className="footer-right">
            <div className="tech-badge-group">
              <span className="tech-badge">React + Vite</span>
              <span className="tech-badge">FastAPI</span>
              <span className="tech-badge">SQLite</span>
            </div>
            <span className="copyright">
              © 2026 NutriScan AI
            </span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (shown on Android / narrow screens) */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabSelect(tab.id)}
              className={`mobile-bottom-btn ${isActive ? 'mobile-bottom-btn-active' : ''}`}
            >
              <Icon className="mobile-bottom-icon" />
              <span className="mobile-bottom-label">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
