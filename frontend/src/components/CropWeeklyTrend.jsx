import React, { useRef } from 'react';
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
  Calendar, 
  MapPin, 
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

const CropWeeklyTrend = ({ crop }) => {
  const { language, getCachedText } = useLanguage();
  const panelRef = useRef(null);

  if (!crop) return null;

  const cropName = crop.name[language] || getCachedText(crop.name.en);
  const marketName = crop.market[language] || getCachedText(crop.market.en);
  const districtName = crop.district[language] || getCachedText(crop.district.en);
  const unitLabel = language === 'kn' ? crop.unitKn : getCachedText(crop.unit);
  const insightText = '';

  // Helper: round to 2dp and format with locale commas
  const fmt = (n) => Number(Number(n).toFixed(2)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Calculate statistics from 7-day data
  const weeklyPrices = crop.weeklyPrices || [];
  const pricesOnly = weeklyPrices.map((item) => item.price);
  const minWeekPrice = pricesOnly.length ? Math.min(...pricesOnly) : crop.minPrice || crop.todayPrice;
  const maxWeekPrice = pricesOnly.length ? Math.max(...pricesOnly) : crop.maxPrice || crop.todayPrice;
  const firstDayPrice = weeklyPrices[0]?.price || crop.todayPrice;
  const sevenDayNetDiff = Number((crop.todayPrice - firstDayPrice).toFixed(2));
  const sevenDayNetPercent = firstDayPrice ? ((sevenDayNetDiff / firstDayPrice) * 100).toFixed(1) : '0.0';
  const isNetPositive = sevenDayNetDiff >= 0;

  // Domain with slight padding
  const yDomainMin = Math.max(0, Math.floor(minWeekPrice * 0.95));
  const yDomainMax = Math.ceil(maxWeekPrice * 1.05);

  return (
    <div className="weekly-trend-panel compact-flow" ref={panelRef}>
      {/* 3 BOXES: VALUE THAT CHANGING */}
      <div className="trend-stats-grid-three">
        {/* BOX 1: Current Live Price */}
        <div className="trend-stat-card primary">
          <div className="stat-card-header">
            <span className="stat-label">{getCachedText('Current APMC Rate')}</span>
            <div className={`stat-badge ${crop.change >= 0 ? 'positive' : 'negative'}`}>
              {crop.change >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
              {crop.change >= 0 ? `+${crop.change}%` : `${crop.change}%`}
            </div>
          </div>
          <div className="stat-number-row">
            <span className="stat-number">₹{fmt(crop.todayPrice)}</span>
            <span className="stat-unit">{unitLabel}</span>
          </div>
          <span className="stat-subtext">
            {marketName}, {districtName}
          </span>
        </div>

        {/* BOX 2: 7-Day Net Variation */}
        <div className="trend-stat-card">
          <div className="stat-card-header">
            <span className="stat-label">{getCachedText('7-Day Net Variation')}</span>
            <span className={`stat-pill ${isNetPositive ? 'pos' : 'neg'}`}>
              {isNetPositive ? `+${sevenDayNetPercent}%` : `${sevenDayNetPercent}%`}
            </span>
          </div>
          <div className="stat-number-row">
            <span className={`stat-number ${isNetPositive ? 'text-green' : 'text-amber'}`}>
              {isNetPositive ? `+₹${fmt(sevenDayNetDiff)}` : `-₹${fmt(Math.abs(sevenDayNetDiff))}`}
            </span>
          </div>
          <span className="stat-subtext">{getCachedText('Net 7-day wholesale price shift')}</span>
        </div>

        {/* BOX 3: Mandi Range & High */}
        <div className="trend-stat-card">
          <div className="stat-card-header">
            <span className="stat-label">{getCachedText('7-Day Traded Range')}</span>
            <span className="stat-pill neutral">{getCachedText('Peak & Low')}</span>
          </div>
          <div className="stat-number-row">
            <span className="stat-number">₹{fmt(minWeekPrice)} – ₹{fmt(maxWeekPrice)}</span>
          </div>
          <span className="stat-subtext">
            {getCachedText('Peak:')} ₹{fmt(maxWeekPrice)} • {getCachedText('Low:')} ₹{fmt(minWeekPrice)}
          </span>
        </div>
      </div>

      {/* VARIATION GRAPH */}
      <div className="trend-chart-container compact-graph">
        <div className="trend-chart-header">
          <div className="graph-title-row">
            <h4 className="variation-graph-heading">
              {getCachedText('Variation Graph:')} <strong>{cropName}</strong>
            </h4>
            <span className="crop-market-badge">
              <MapPin size={13} />
              {marketName} ({crop.category ? (crop.category[language] || getCachedText(crop.category.en)) : ''})
            </span>
          </div>
          <span className="trend-dates-range">
            <Calendar size={13} />
            {weeklyPrices[0]?.date} — {weeklyPrices[weeklyPrices.length - 1]?.date || 'Today'}
          </span>
        </div>

        <div style={{ width: '100%', height: 230 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={weeklyPrices}
              margin={{ top: 15, right: 20, left: 0, bottom: 5 }}
            >
              <defs>
                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={isNetPositive ? '#2d6a4f' : '#d97706'} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={isNetPositive ? '#2d6a4f' : '#d97706'} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eae7df" />
              <XAxis 
                dataKey="date" 
                stroke="#686d65" 
                fontSize={12} 
                tickLine={false} 
              />
              <YAxis 
                domain={[yDomainMin, yDomainMax]} 
                stroke="#686d65" 
                fontSize={11} 
                tickFormatter={(val) => `₹${val}`}
                tickLine={false}
                axisLine={false}
                width={55}
              />
              <Tooltip content={<TrendTooltip unit={unitLabel} />} />
              <Area 
                type="monotone" 
                dataKey="price" 
                stroke={isNetPositive ? '#1b4332' : '#d97706'} 
                strokeWidth={2.5} 
                fillOpacity={1} 
                fill="url(#priceGradient)"
                activeDot={{ r: 5, fill: '#1b4332', stroke: '#fff', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

      </div>
    </div>
  );
};

export default CropWeeklyTrend;
