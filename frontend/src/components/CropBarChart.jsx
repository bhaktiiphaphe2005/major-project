import React from 'react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Cell, 
  CartesianGrid 
} from 'recharts';
import { TrendingUp, TrendingDown, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const CustomTooltip = ({ active, payload, language }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const cropName = data.name[language] || data.name.en;
    const marketName = data.market[language] || data.market.en;
    const isUp = data.change >= 0;

    return (
      <div className="custom-chart-tooltip">
        <div className="tooltip-header">
          <span className="tooltip-title">{cropName}</span>
          <span className="tooltip-market">{marketName}</span>
        </div>
        <div className="tooltip-body">
          <div className="tooltip-row">
            <span className="tooltip-label">Today's Price:</span>
            <span className="tooltip-value">₹{data.todayPrice.toLocaleString()}</span>
          </div>
          <div className="tooltip-row">
            <span className="tooltip-label">Unit:</span>
            <span className="tooltip-unit">{language === 'kn' ? data.unitKn : data.unit}</span>
          </div>
          <div className="tooltip-row">
            <span className="tooltip-label">24h Change:</span>
            <span className={`tooltip-change ${isUp ? 'positive' : 'negative'}`}>
              {isUp ? `+${data.change}%` : `${data.change}%`}
            </span>
          </div>
        </div>
        <div className="tooltip-footer">
          <span>Click bar to inspect 7-day trend analysis ↓</span>
        </div>
      </div>
    );
  }
  return null;
};

// Clickable Y-Axis Tick component
const CustomYAxisTick = ({ x, y, payload, chartData, selectedCrop, onSelectCrop }) => {
  const item = chartData.find(d => d.displayName === payload.value);
  const isSelected = item && selectedCrop && item.id === selectedCrop.id;

  return (
    <g 
      transform={`translate(${x},${y})`}
      style={{ cursor: 'pointer' }}
      onClick={() => {
        if (item) onSelectCrop(item);
      }}
    >
      <text
        x={-8}
        y={4}
        textAnchor="end"
        fill={isSelected ? '#155724' : '#2b3a2c'}
        fontWeight={isSelected ? 700 : 500}
        fontSize={13}
      >
        {payload.value}
      </text>
    </g>
  );
};

const CropBarChart = ({ crops, selectedCrop, onSelectCrop }) => {
  const { language, t } = useLanguage();

  // Prepare chart data with localized names for display
  const chartData = crops.map((crop) => ({
    ...crop,
    displayName: crop.name[language] || crop.name.en,
    shortMarket: crop.market[language] || crop.market.en
  }));

  const handleBarClick = (data) => {
    if (!data) return;
    const cropData = data.payload || data;
    onSelectCrop(cropData);
  };

  return (
    <div className="crop-barchart-card">
      <div className="chart-header-row">
        <div>
          <h3 className="chart-title">{t('allCrops')} — Karnataka APMC Daily Rates</h3>
          <p className="chart-subtitle">{t('selectCropHint')}</p>
        </div>
        {selectedCrop && (
          <div className="selected-crop-pill">
            <CheckCircle2 size={16} />
            <span>Currently Analyzing: <strong>{selectedCrop.name[language] || selectedCrop.name.en}</strong></span>
          </div>
        )}
      </div>

      <div className="barchart-wrapper" style={{ width: '100%', height: 490 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={chartData}
            margin={{ top: 10, right: 30, left: 30, bottom: 20 }}
            onClick={(state) => {
              if (state && state.activePayload && state.activePayload[0]) {
                handleBarClick(state.activePayload[0].payload);
              }
            }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eae7df" />
            <XAxis 
              type="number" 
              tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
              stroke="#8c8980"
              fontSize={12}
            />
            <YAxis 
              type="category" 
              dataKey="displayName" 
              stroke="#433e38"
              width={160}
              tick={
                <CustomYAxisTick 
                  chartData={chartData} 
                  selectedCrop={selectedCrop} 
                  onSelectCrop={onSelectCrop} 
                />
              }
            />
            <Tooltip 
              content={<CustomTooltip language={language} />} 
              cursor={{ fill: 'rgba(46, 125, 50, 0.09)', radius: 8 }}
            />
            <Bar 
              dataKey="todayPrice" 
              radius={[0, 8, 8, 0]} 
              cursor="pointer"
              animationDuration={600}
              onClick={handleBarClick}
            >
              {chartData.map((entry) => {
                const isSelected = selectedCrop?.id === entry.id;
                return (
                  <Cell
                    key={`bar-${entry.id}`}
                    fill={isSelected ? '#1e7e34' : '#4d8c52'}
                    className={`bar-cell ${isSelected ? 'bar-cell-active' : ''}`}
                    stroke={isSelected ? '#155724' : 'transparent'}
                    strokeWidth={isSelected ? 2 : 0}
                    style={{ cursor: 'pointer' }}
                    onClick={(e) => {
                      e?.stopPropagation?.();
                      handleBarClick(entry);
                    }}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Quick clickable chips below the chart */}
      <div className="crop-chips-grid">
        {crops.map((crop) => {
          const isSelected = selectedCrop?.id === crop.id;
          const isUp = crop.change >= 0;
          return (
            <button
              key={crop.id}
              onClick={() => onSelectCrop(crop)}
              className={`crop-chip-btn ${isSelected ? 'active' : ''}`}
            >
              <span className="crop-chip-name">{crop.name[language] || crop.name.en}</span>
              <span className="crop-chip-price">₹{crop.todayPrice.toLocaleString()}</span>
              <span className={`crop-chip-change ${isUp ? 'positive' : 'negative'}`}>
                {isUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {Math.abs(crop.change)}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default CropBarChart;
