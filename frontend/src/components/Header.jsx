import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Globe, Sprout, ChevronDown, ChevronUp, TrendingUp } from 'lucide-react';
import Button from './Button';
import { useLanguage } from '../context/LanguageContext';

const Header = () => {
  const { language, toggleLanguage, t } = useLanguage();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const location = useLocation();

  const languages = [
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'हिंदी' },
    { code: 'kn', label: 'ಕನ್ನಡ' },
    { code: 'mr', label: 'मराठी' }
  ];

  const currentLangLabel = languages.find(l => l.code === language)?.label;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="header">
      <Link to="/" className="logo-link">
        <div className="logo-container">
          <div className="logo-icon">
            <Sprout size={24} />
          </div>
          <div className="logo-text">
            <span className="logo-title">{t('appName')}</span>
            <span className="logo-subtitle">{t('appSubtitle')}</span>
          </div>
        </div>
      </Link>

      <nav className="header-nav">
        <Link 
          to="/market-price" 
          className={`nav-link-btn ${location.pathname === '/market-price' ? 'active' : ''}`}
        >
          <TrendingUp size={16} />
          <span>{t('marketPriceNav')}</span>
        </Link>
      </nav>
      
      <div className="header-actions">
        <div className="language-dropdown-container" ref={dropdownRef}>
          <button 
            className="lang-selector" 
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          >
            <Globe size={18} />
            {currentLangLabel}
            {isDropdownOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          
          {isDropdownOpen && (
            <div className="language-dropdown-menu">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  className={`language-dropdown-item ${language === lang.code ? 'active' : ''}`}
                  onClick={() => {
                    toggleLanguage(lang.code);
                    setIsDropdownOpen(false);
                  }}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <Button variant="outline">{t('login')}</Button>
        <Button variant="primary">{t('signUp')}</Button>
      </div>
    </header>
  );
};

export default Header;
