/**
 * 7-Day Crop Price Predictor
 *
 * Uses the same transparent forecasting formula as the Spring Boot backend:
 * 1) Linear regression trend over past 7 days
 * 2) Linearly weighted moving average (recent days weighted higher)
 * 3) Mandi arrival volume supply-pressure adjustment
 */

function round2(n) {
  return Math.round(n * 100) / 100;
}

export function getCropPrediction(crop) {
  if (!crop) return null;

  // Use backend-computed prediction if available
  if (crop.prediction && crop.prediction.predictedPrice !== undefined && crop.prediction.predictedPrice !== null) {
    return {
      predictedPrice: Number(crop.prediction.predictedPrice),
      predictedMin: Number(crop.prediction.predictedMin),
      predictedMax: Number(crop.prediction.predictedMax),
      expectedChangePercent: Number(crop.prediction.expectedChangePercent || 0),
      confidencePercent: Number(crop.prediction.confidencePercent || 85),
      trendSignal: crop.prediction.trendSignal || 'STABLE',
      advisoryKey: crop.prediction.advisoryKey || 'STEADY_MARKET',
      daysAnalyzed: Number(crop.prediction.daysAnalyzed || 7),
    };
  }

  const weekly = Array.isArray(crop.weeklyPrices) ? crop.weeklyPrices : [];
  if (weekly.length === 0) {
    const base = Number(crop.todayPrice || 0);
    return {
      predictedPrice: base,
      predictedMin: base,
      predictedMax: base,
      expectedChangePercent: 0,
      confidencePercent: 75,
      trendSignal: 'STABLE',
      advisoryKey: 'STEADY_MARKET',
      daysAnalyzed: 0,
    };
  }

  // Analyze preceding days without peeking at today's actual price when weeklyPrices ends at todayPrice
  const lastPoint = weekly[weekly.length - 1];
  const history =
    weekly.length > 1 && Number(lastPoint.price) === Number(crop.todayPrice)
      ? weekly.slice(0, -1)
      : weekly;

  const n = history.length;
  if (n === 1) {
    const p = Number(history[0].price);
    return {
      predictedPrice: p,
      predictedMin: p,
      predictedMax: p,
      expectedChangePercent: 0,
      confidencePercent: 75,
      trendSignal: 'STABLE',
      advisoryKey: 'STEADY_MARKET',
      daysAnalyzed: 1,
    };
  }

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;
  let weightedSum = 0;
  let weightTotal = 0;
  let arrivalSum = 0;

  for (let i = 0; i < n; i++) {
    const price = Number(history[i].price);
    const arrival = Number(history[i].arrivalTons || 100);
    const weight = i + 1;

    sumX += i;
    sumY += price;
    sumXY += i * price;
    sumX2 += i * i;

    weightedSum += weight * price;
    weightTotal += weight;
    arrivalSum += arrival;
  }

  const meanPrice = sumY / n;
  const denom = n * sumX2 - sumX * sumX;
  const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  const intercept = (sumY - slope * sumX) / n;
  const trendForecast = intercept + slope * n;
  const lastHistoricalPrice = Number(history[n - 1].price);
  const wma = weightedSum / weightTotal;
  const momentumForecast = 0.75 * lastHistoricalPrice + 0.25 * wma + 0.65 * slope;

  const avgArrival = arrivalSum / n;
  const latestArrival = Number(history[n - 1].arrivalTons || avgArrival);
  let supplyAdj = avgArrival > 0 ? ((avgArrival - latestArrival) / avgArrival) * 0.025 : 0;
  supplyAdj = Math.max(-0.01, Math.min(0.01, supplyAdj));

  const rawPrediction = 0.5 * trendForecast + 0.5 * momentumForecast;
  const adjusted = rawPrediction * (1 + supplyAdj);
  const predicted = Math.max(meanPrice * 0.9, Math.min(meanPrice * 1.1, adjusted));

  const sqDiffSum = history.reduce((acc, item) => {
    const diff = Number(item.price) - meanPrice;
    return acc + diff * diff;
  }, 0);
  const stdDev = Math.sqrt(sqDiffSum / n);
  const cv = meanPrice > 0 ? stdDev / meanPrice : 0;
  const confidence = Math.max(72, Math.min(96, 96 - cv * 250));

  const expectedChangePct =
    lastHistoricalPrice > 0 ? ((predicted - lastHistoricalPrice) / lastHistoricalPrice) * 100 : 0;

  const trendSignal = expectedChangePct > 0.4 ? 'UP' : expectedChangePct < -0.4 ? 'DOWN' : 'STABLE';
  const advisoryKey =
    trendSignal === 'UP'
      ? 'SELL_FAVORABLE'
      : trendSignal === 'DOWN'
      ? 'HOLD_IF_POSSIBLE'
      : 'STEADY_MARKET';

  return {
    predictedPrice: round2(predicted),
    predictedMin: round2(Math.max(0, predicted - 0.5 * stdDev)),
    predictedMax: round2(predicted + 0.5 * stdDev),
    expectedChangePercent: round2(expectedChangePct),
    confidencePercent: Math.round(confidence * 10) / 10,
    trendSignal,
    advisoryKey,
    daysAnalyzed: n,
  };
}
