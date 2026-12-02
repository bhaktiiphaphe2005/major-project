package com.agri.market.dto;

import java.math.BigDecimal;

/**
 * Holds today's predicted crop price derived from analyzing the past 7 days
 * of wholesale prices and mandi arrival volumes.
 */
public class PricePredictionDTO {
    private BigDecimal predictedPrice;
    private BigDecimal predictedMin;
    private BigDecimal predictedMax;
    private Double expectedChangePercent;
    private Double confidencePercent;
    private String trendSignal; // UP, DOWN, STABLE
    private String advisoryKey; // SELL_FAVORABLE, HOLD_IF_POSSIBLE, STEADY_MARKET
    private String basisSummary;
    private Integer daysAnalyzed;

    public PricePredictionDTO() {
    }

    public BigDecimal getPredictedPrice() {
        return predictedPrice;
    }

    public void setPredictedPrice(BigDecimal predictedPrice) {
        this.predictedPrice = predictedPrice;
    }

    public BigDecimal getPredictedMin() {
        return predictedMin;
    }

    public void setPredictedMin(BigDecimal predictedMin) {
        this.predictedMin = predictedMin;
    }

    public BigDecimal getPredictedMax() {
        return predictedMax;
    }

    public void setPredictedMax(BigDecimal predictedMax) {
        this.predictedMax = predictedMax;
    }

    public Double getExpectedChangePercent() {
        return expectedChangePercent;
    }

    public void setExpectedChangePercent(Double expectedChangePercent) {
        this.expectedChangePercent = expectedChangePercent;
    }

    public Double getConfidencePercent() {
        return confidencePercent;
    }

    public void setConfidencePercent(Double confidencePercent) {
        this.confidencePercent = confidencePercent;
    }

    public String getTrendSignal() {
        return trendSignal;
    }

    public void setTrendSignal(String trendSignal) {
        this.trendSignal = trendSignal;
    }

    public String getAdvisoryKey() {
        return advisoryKey;
    }

    public void setAdvisoryKey(String advisoryKey) {
        this.advisoryKey = advisoryKey;
    }

    public String getBasisSummary() {
        return basisSummary;
    }

    public void setBasisSummary(String basisSummary) {
        this.basisSummary = basisSummary;
    }

    public Integer getDaysAnalyzed() {
        return daysAnalyzed;
    }

    public void setDaysAnalyzed(Integer daysAnalyzed) {
        this.daysAnalyzed = daysAnalyzed;
    }
}
