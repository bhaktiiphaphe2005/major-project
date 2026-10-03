import React, { useRef, useEffect } from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  Calendar, 
  MapPin, 
  Package, 
  Sparkles, 
  X,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const TrendTooltip = ({ active, payload, label, unit }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="trend-tooltip">
        <div className="trend-tooltip-date">{label}</div>
        <div className="trend-tooltip-price">
          ₹{data.price.toLocaleString()} <span className="trend-tooltip-unit">{unit}</span>
        </div>
        {data.arrivalTons && (
          <div className="trend-tooltip-arrival">
            Arrivals: <strong>{data.arrivalTons} tonnes</strong>
          </div>
        )}
      </div>
    );
  }
  return null;
};

const CropWeeklyTrend = ({ crop, onClose }) => {
  const { language, t } = useLanguage();
  const panelRef = useRef(null);

  useEffect(() => {
    if (panelRef.current) {
      panelRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [crop?.id]);

  if (!crop) return null;

  const cropName = crop.name[language] || crop.name.en;
  const marketName = crop.market[language] || crop.market.en;
  const districtName = crop.district[language] || crop.district.en;
  const unitLabel = language === 'kn' ? crop.unitKn : crop.unit;
  const insightText = crop.insights[language] || crop.insights.en;

  // Calculate statistics from 7-day data
  const weeklyPrices = crop.weeklyPrices || [];
  const pricesOnly = weeklyPrices.map((item) => item.price);
  const minWeekPrice = Math.min(...pricesOnly);
  const maxWeekPrice = Math.max(...pricesOnly);
  const firstDayPrice = weeklyPrices[0]?.price || crop.todayPrice;
  const sevenDayNetDiff = crop.todayPrice - firstDayPrice;
  const sevenDayNetPercent = ((sevenDayNetDiff / firstDayPrice) * 100).toFixed(2);
  const isNetPositive = sevenDayNetDiff >= 0;

  // Calculate domain with padding so fluctuations are visually clear
  const yDomainMin = Math.max(0, Math.floor(minWeekPrice * 0.94));
  const yDomainMax = Math.ceil(maxWeekPrice * 1.06);

  return (
    <div className="weekly-trend-panel" ref={panelRef}>
      <div className="trend-panel-header">
        <div className="trend-header-left">
          <div className="trend-crop-badge">
            <Sparkles size={18} />
            <span>{t('weeklyTrendTitle')}</span>
          </div>
          <h2 className="trend-crop-title">
            {cropName}
            <span className="trend-crop-sub">({crop.category[language] || crop.category.en})</span>
          </h2>
          <div className="trend-crop-location">
            <MapPin size={15} />
            <span>{marketName}, {districtName}</span>
          </div>
        </div>

        <button 
          onClick={onClose} 
          className="trend-close-btn"
          aria-label="Close trend panel"
        >
          <X size={20} />
        </button>
      </div>

      {/* Stats Cards Row */}
      <div className="trend-stats-grid">
        <div className="trend-stat-card primary">
          <span className="stat-label">{t('currentPrice')}</span>
          <div className="stat-number-row">
            <span className="stat-number">₹{crop.todayPrice.toLocaleString()}</span>
            <span className="stat-unit">{unitLabel}</span>
          </div>
          <div className={`stat-badge ${crop.change >= 0 ? 'positive' : 'negative'}`}>
            {crop.change >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {crop.change >= 0 ? `+${crop.change}%` : `${crop.change}%`} (24h)
          </div>
        </div>

        <div className="trend-stat-card">
          <span className="stat-label">7-Day Net Shift</span>
          <div className="stat-number-row">
            <span className={`stat-number ${isNetPositive ? 'text-green' : 'text-amber'}`}>
              {isNetPositive ? `+₹${sevenDayNetDiff}` : `-₹${Math.abs(sevenDayNetDiff)}`}
            </span>
          </div>
          <span className="stat-subtext">
            {isNetPositive ? `+${sevenDayNetPercent}%` : `${sevenDayNetPercent}%`} over 7 days
          </span>
        </div>

        <div className="trend-stat-card">
          <span className="stat-label">{t('weekHigh')}</span>
          <div className="stat-number-row">
            <span className="stat-number">₹{maxWeekPrice.toLocaleString()}</span>
          </div>
          <span className="stat-subtext">Peak wholesale value</span>
        </div>

        <div className="trend-stat-card">
          <span className="stat-label">{t('weekLow')}</span>
          <div className="stat-number-row">
            <span className="stat-number">₹{minWeekPrice.toLocaleString()}</span>
          </div>
          <span className="stat-subtext">Lowest traded rate</span>
        </div>

        <div className="trend-stat-card">
          <span className="stat-label">{t('mandiArrivals')}</span>
          <div className="stat-number-row">
            <span className="stat-number">{weeklyPrices[weeklyPrices.length - 1]?.arrivalTons || 120}</span>
            <span className="stat-unit">{t('tons')}</span>
          </div>
          <span className="stat-subtext">Recorded today</span>
        </div>
      </div>

      {/* Chart Section */}
      <div className="trend-chart-container">
        <div className="trend-chart-header">
          <h4>7-Day Price Movement Graph ({unitLabel})</h4>
          <span className="trend-dates-range">
            <Calendar size={14} />
            {weeklyPrices[0]?.date} — {weeklyPrices[weeklyPrices.length - 1]?.date}, 2026
          </span>
        </div>

        <div style={{ width: '100%', height: 320 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={weeklyPrices}
              margin={{ top: 20, right: 30, left: 10, bottom: 10 }}
            >
              <defs>
                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={isNetPositive ? '#2e7d32' : '#d97706'} stopOpacity={0.4} />
                  <stop offset="95%" stopColor={isNetPositive ? '#2e7d32' : '#d97706'} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ece8de" />
              <XAxis 
                dataKey="date" 
                stroke="#706d64" 
                fontSize={12} 
                tickLine={false} 
              />
              <YAxis 
                domain={[yDomainMin, yDomainMax]} 
                stroke="#706d64" 
                fontSize={12} 
                tickFormatter={(val) => `₹${val}`}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<TrendTooltip unit={unitLabel} />} />
              <Area 
                type="monotone" 
                dataKey="price" 
                stroke={isNetPositive ? '#1e7e34' : '#d97706'} 
                strokeWidth={3} 
                fillOpacity={1} 
                fill="url(#priceGradient)"
                activeDot={{ r: 6, fill: '#1e7e34', stroke: '#fff', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Advisory Insight */}
      <div className="trend-insight-box">
        <div className="insight-icon-col">
          <Sparkles size={20} className="insight-sparkle" />
        </div>
        <div className="insight-content">
          <h5>{t('marketInsights')}</h5>
          <p>{insightText}</p>
        </div>
      </div>
    </div>
  );
};

export default CropWeeklyTrend;
