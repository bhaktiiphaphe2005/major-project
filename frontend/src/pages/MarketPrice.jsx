import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Search, 
  Filter, 
  TrendingUp, 
  Calendar, 
  Sparkles, 
  ShieldCheck, 
  RefreshCw,
  Award,
  Layers
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { karnatakaCropsData } from '../data/cropPrices';
import CropBarChart from '../components/CropBarChart';
import CropWeeklyTrend from '../components/CropWeeklyTrend';
import Header from '../components/Header';

const MarketPrice = () => {
  const { language, t } = useLanguage();
  const [selectedCropId, setSelectedCropId] = useState(karnatakaCropsData[0].id);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Filter crops by search query and category
  const filteredCrops = useMemo(() => {
    return karnatakaCropsData.filter((crop) => {
      const nameEn = crop.name.en.toLowerCase();
      const nameKn = crop.name.kn.toLowerCase();
      const marketEn = crop.market.en.toLowerCase();
      const marketKn = crop.market.kn.toLowerCase();
      const query = searchQuery.toLowerCase().trim();

      const matchesSearch = 
        !query || 
        nameEn.includes(query) || 
        nameKn.includes(query) || 
        marketEn.includes(query) || 
        marketKn.includes(query);

      const matchesCategory = 
        selectedCategory === 'ALL' || 
        crop.category.en.toUpperCase() === selectedCategory.toUpperCase();

      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  const selectedCrop = useMemo(() => {
    return karnatakaCropsData.find((c) => c.id === selectedCropId) || filteredCrops[0] || null;
  }, [selectedCropId, filteredCrops]);

  // Categories list
  const categories = [
    { id: 'ALL', label: { en: 'All Crops', kn: 'ಎಲ್ಲಾ ಬೆಳೆಗಳು' } },
    { id: 'CEREAL', label: { en: 'Cereals & Millets', kn: 'ಧಾನ್ಯ ಮತ್ತು ಸಿರಿಧಾನ್ಯ' } },
    { id: 'VEGETABLE', label: { en: 'Vegetables', kn: 'ತರಕಾರಿಗಳು' } },
    { id: 'PULSE', label: { en: 'Pulses', kn: 'ದ್ವಿದಳ ಧಾನ್ಯ' } },
    { id: 'COMMERCIAL', label: { en: 'Commercial Crops', kn: 'ವಾಣಿಜ್ಯ ಬೆಳೆಗಳು' } }
  ];

  return (
    <div className="market-price-page">
      <Header />

      <main className="market-price-container">
        {/* Top Breadcrumb & Live Indicator */}
        <div className="market-top-bar">
          <Link to="/" className="back-link">
            <ArrowLeft size={18} />
            <span>{t('backToHome')}</span>
          </Link>

          <div className="live-status-indicator">
            <span className="live-dot pulse"></span>
            <span className="live-text">{t('liveBadge')}</span>
            <span className="live-time">• Updated Today, 01 Oct 2026</span>
          </div>
        </div>

        {/* Hero Title Section */}
        <div className="market-hero-heading">
          <div className="market-title-badge">
            <Sparkles size={16} />
            <span>Karnataka Agri-Mandi Portal</span>
          </div>
          <h1>{t('marketPriceTitle')}</h1>
          <p>{t('marketPriceSubtitle')}</p>
        </div>

        {/* Quick Highlights Metrics */}
        <div className="highlights-row">
          <div className="highlight-card">
            <div className="highlight-icon green">
              <TrendingUp size={22} />
            </div>
            <div>
              <span className="highlight-label">Today's Top Gainer</span>
              <h4 className="highlight-val">Tomato (Kolar)</h4>
              <span className="highlight-sub positive">+8.33% today</span>
            </div>
          </div>

          <div className="highlight-card">
            <div className="highlight-icon gold">
              <Award size={22} />
            </div>
            <div>
              <span className="highlight-label">Highest Value Crop</span>
              <h4 className="highlight-val">Arecanut (Shivamogga)</h4>
              <span className="highlight-sub">₹48,600 / Quintal</span>
            </div>
          </div>

          <div className="highlight-card">
            <div className="highlight-icon blue">
              <Layers size={22} />
            </div>
            <div>
              <span className="highlight-label">Coverage</span>
              <h4 className="highlight-val">10 APMC Mandis</h4>
              <span className="highlight-sub">Major Karnataka Hubs</span>
            </div>
          </div>

          <div className="highlight-card">
            <div className="highlight-icon purple">
              <ShieldCheck size={22} />
            </div>
            <div>
              <span className="highlight-label">Verification</span>
              <h4 className="highlight-val">e-NAM & APMC</h4>
              <span className="highlight-sub">Direct wholesale data</span>
            </div>
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="filters-control-bar">
          <div className="search-input-box">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder={t('searchCropPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button className="clear-search-btn" onClick={() => setSearchQuery('')}>
                ×
              </button>
            )}
          </div>

          <div className="category-tabs-group">
            {categories.map((cat) => (
              <button
                key={cat.id}
                className={`category-tab-btn ${selectedCategory === cat.id ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat.id)}
              >
                {cat.label[language] || cat.label.en}
              </button>
            ))}
          </div>
        </div>

        {/* Section 1: Interactive Bar Chart */}
        <section className="chart-main-section">
          <CropBarChart 
            crops={filteredCrops} 
            selectedCrop={selectedCrop}
            onSelectCrop={(crop) => {
              if (crop && crop.id) {
                setSelectedCropId(crop.id);
              }
            }}
          />
        </section>

        {/* Section 2: 7-Day Trend Analysis Panel for Selected Crop */}
        {selectedCrop && (
          <section className="trend-analysis-section" id="crop-trend-analysis">
            <CropWeeklyTrend 
              crop={selectedCrop} 
              onClose={() => setSelectedCropId(null)}
            />
          </section>
        )}
      </main>
    </div>
  );
};

export default MarketPrice;
