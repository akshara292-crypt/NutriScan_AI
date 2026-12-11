import React, { useState } from 'react';
import { LeafIcon, ScanIcon, ChatIcon, DashboardIcon, HistoryIcon, MenuIcon, CloseIcon } from './Icons';

export default function Navbar({ activeTab, setActiveTab }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'home', label: 'Home', icon: LeafIcon },
    { id: 'scanner', label: 'Food Scanner', icon: ScanIcon },
    { id: 'chat', label: 'AI Chat', icon: ChatIcon },
    { id: 'dashboard', label: 'Nutrition Dashboard', icon: DashboardIcon },
    { id: 'history', label: 'Food History', icon: HistoryIcon },
  ];

  const handleSelect = (id) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="navbar-container">
      <div className="navbar-inner">
        {/* Brand */}
        <div className="navbar-brand" onClick={() => handleSelect('home')} role="button" tabIndex={0}>
          <div className="brand-logo-wrapper">
          <img
            src="/nutriscan-logo.png"
            alt="NutriScan AI Logo"
            className="navbar-logo"
          />
        </div>

      <div className="brand-text">
        <span className="brand-title">
          NutriScan <span className="brand-accent">AI</span>
        </span>
        <span className="brand-tagline">Scan • Learn • Eat</span>
      </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="desktop-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`nav-button ${isActive ? 'nav-button-active' : ''}`}
              >
                <Icon className="nav-icon" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Mobile Hamburger Button */}
        <div className="mobile-toggle">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="mobile-menu-btn"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <CloseIcon className="toggle-icon" /> : <MenuIcon className="toggle-icon" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="mobile-nav-drawer">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`mobile-nav-item ${isActive ? 'mobile-nav-item-active' : ''}`}
              >
                <Icon className="nav-icon" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}
