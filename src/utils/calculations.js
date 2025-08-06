/**
 * Financial Calculations Utility
 * Handles all portfolio and trading calculations
 */
export class FinancialCalculations {
  
  /**
   * Calculate position size based on portfolio value and risk
   */
  static calculatePositionSize(portfolioValue, riskPercent, entryPrice, stopLoss) {
    if (!portfolioValue || !riskPercent || !entryPrice || !stopLoss) {
      return null;
    }

    const riskAmount = portfolioValue * (riskPercent / 100);
    const riskPerShare = Math.abs(entryPrice - stopLoss);
    
    if (riskPerShare === 0) {
      return null;
    }

    const shares = Math.floor(riskAmount / riskPerShare);
    const totalCost = shares * entryPrice;
    const maxLoss = shares * riskPerShare;

    return {
      shares,
      totalCost: totalCost.toFixed(2),
      maxLoss: maxLoss.toFixed(2),
      riskAmount: riskAmount.toFixed(2),
      riskPerShare: riskPerShare.toFixed(2)
    };
  }

  /**
   * Calculate risk to reward ratio
   */
  static calculateRiskReward(entryPrice, stopLoss, targetPrice) {
    if (!entryPrice || !stopLoss || !targetPrice) {
      return null;
    }

    const risk = Math.abs(entryPrice - stopLoss);
    const reward = Math.abs(targetPrice - entryPrice);
    
    if (risk === 0) {
      return null;
    }

    const ratio = reward / risk;
    const breakeven = entryPrice;
    const maxLoss = -risk;
    const maxGain = reward;
    const lossPercent = (risk / entryPrice) * 100;
    const gainPercent = (reward / entryPrice) * 100;

    return {
      ratio: ratio.toFixed(2),
      risk: risk.toFixed(2),
      reward: reward.toFixed(2),
      breakeven: breakeven.toFixed(2),
      maxLoss: maxLoss.toFixed(2),
      maxGain: maxGain.toFixed(2),
      lossPercent: lossPercent.toFixed(2),
      gainPercent: gainPercent.toFixed(2),
      isGoodRatio: ratio >= 2.0
    };
  }

  /**
   * Calculate portfolio metrics
   */
  static calculatePortfolioMetrics(holdings) {
    let totalValue = 0;
    let totalInvested = 0;
    let totalPnL = 0;

    holdings.forEach(holding => {
      const currentValue = holding.quantity * holding.currentPrice;
      const investedValue = holding.quantity * holding.buyPrice;
      const pnl = currentValue - investedValue;

      totalValue += currentValue;
      totalInvested += investedValue;
      totalPnL += pnl;
    });

    const totalReturn = totalInvested > 0 ? (totalPnL / totalInvested) * 100 : 0;

    return {
      totalValue: totalValue.toFixed(2),
      totalInvested: totalInvested.toFixed(2),
      totalPnL: totalPnL.toFixed(2),
      totalReturn: totalReturn.toFixed(2),
      holdingsCount: holdings.length,
      avgValue: holdings.length > 0 ? (totalValue / holdings.length).toFixed(2) : '0.00'
    };
  }

  /**
   * Calculate individual holding metrics
   */
  static calculateHoldingMetrics(holding) {
    const currentValue = holding.quantity * holding.currentPrice;
    const investedValue = holding.quantity * holding.buyPrice;
    const pnl = currentValue - investedValue;
    const pnlPercent = investedValue > 0 ? (pnl / investedValue) * 100 : 0;

    // Stop loss and target calculations
    let stopLossDistance = null;
    let targetDistance = null;
    let riskReward = null;

    if (holding.stopLoss && holding.stopLoss > 0) {
      stopLossDistance = ((holding.currentPrice - holding.stopLoss) / holding.currentPrice) * 100;
    }

    if (holding.targetPrice && holding.targetPrice > 0) {
      targetDistance = ((holding.targetPrice - holding.currentPrice) / holding.currentPrice) * 100;
    }

    if (holding.stopLoss && holding.targetPrice) {
      const risk = Math.abs(holding.currentPrice - holding.stopLoss);
      const reward = Math.abs(holding.targetPrice - holding.currentPrice);
      riskReward = risk > 0 ? reward / risk : 0;
    }

    return {
      currentValue: currentValue.toFixed(2),
      investedValue: investedValue.toFixed(2),
      pnl: pnl.toFixed(2),
      pnlPercent: pnlPercent.toFixed(2),
      stopLossDistance: stopLossDistance ? stopLossDistance.toFixed(2) : null,
      targetDistance: targetDistance ? targetDistance.toFixed(2) : null,
      riskReward: riskReward ? riskReward.toFixed(2) : null,
      isProfit: pnl > 0,
      isLoss: pnl < 0
    };
  }

  /**
   * Calculate sector allocation
   */
  static calculateSectorAllocation(holdings) {
    const sectorTotals = {};
    let totalValue = 0;

    holdings.forEach(holding => {
      const value = holding.quantity * holding.currentPrice;
      totalValue += value;

      const sector = holding.sector || 'Others';
      if (!sectorTotals[sector]) {
        sectorTotals[sector] = 0;
      }
      sectorTotals[sector] += value;
    });

    const sectorAllocations = Object.keys(sectorTotals).map(sector => ({
      sector,
      value: sectorTotals[sector].toFixed(2),
      percentage: totalValue > 0 ? ((sectorTotals[sector] / totalValue) * 100).toFixed(1) : '0.0'
    })).sort((a, b) => b.value - a.value);

    return {
      allocations: sectorAllocations,
      totalValue: totalValue.toFixed(2),
      sectorsCount: sectorAllocations.length
    };
  }

  /**
   * Calculate top performers
   */
  static calculateTopPerformers(holdings, limit = 5) {
    const performanceData = holdings.map(holding => {
      const metrics = this.calculateHoldingMetrics(holding);
      return {
        ...holding,
        ...metrics
      };
    });

    const topGainers = performanceData
      .filter(h => parseFloat(h.pnlPercent) > 0)
      .sort((a, b) => parseFloat(b.pnlPercent) - parseFloat(a.pnlPercent))
      .slice(0, limit);

    const topLosers = performanceData
      .filter(h => parseFloat(h.pnlPercent) < 0)
      .sort((a, b) => parseFloat(a.pnlPercent) - parseFloat(b.pnlPercent))
      .slice(0, limit);

    return {
      topGainers,
      topLosers,
      bestPerformer: topGainers.length > 0 ? topGainers[0] : null,
      worstPerformer: topLosers.length > 0 ? topLosers[0] : null
    };
  }

  /**
   * Calculate risk metrics
   */
  static calculateRiskMetrics(holdings) {
    const metrics = this.calculatePortfolioMetrics(holdings);
    const sectorAllocation = this.calculateSectorAllocation(holdings);
    
    // Calculate concentration risk
    const maxSectorAllocation = Math.max(...sectorAllocation.allocations.map(s => parseFloat(s.percentage)));
    const isConcentrated = maxSectorAllocation > 40; // More than 40% in one sector
    
    // Calculate stop loss coverage
    const holdingsWithStopLoss = holdings.filter(h => h.stopLoss && h.stopLoss > 0);
    const stopLossCoverage = holdings.length > 0 ? (holdingsWithStopLoss.length / holdings.length) * 100 : 0;
    
    // Calculate position sizes
    const positionSizes = holdings.map(h => {
      const value = h.quantity * h.currentPrice;
      const totalValue = parseFloat(metrics.totalValue);
      return totalValue > 0 ? (value / totalValue) * 100 : 0;
    });
    
    const maxPositionSize = Math.max(...positionSizes);
    const avgPositionSize = positionSizes.length > 0 ? positionSizes.reduce((a, b) => a + b) / positionSizes.length : 0;
    
    return {
      concentrationRisk: {
        maxSectorAllocation: maxSectorAllocation.toFixed(1),
        isConcentrated,
        maxSector: sectorAllocation.allocations[0]?.sector || 'N/A'
      },
      stopLossMetrics: {
        coverage: stopLossCoverage.toFixed(1),
        coveredHoldings: holdingsWithStopLoss.length,
        totalHoldings: holdings.length,
        isWellProtected: stopLossCoverage >= 80
      },
      positionSizing: {
        maxPosition: maxPositionSize.toFixed(1),
        avgPosition: avgPositionSize.toFixed(1),
        isOverConcentrated: maxPositionSize > 20 // Single position > 20%
      },
      diversification: {
        sectorsCount: sectorAllocation.sectorsCount,
        holdingsCount: holdings.length,
        isWellDiversified: sectorAllocation.sectorsCount >= 3 && holdings.length >= 5
      }
    };
  }

  /**
   * Calculate moving averages
   */
  static calculateMovingAverage(prices, period) {
    if (!prices || prices.length < period) {
      return [];
    }

    const movingAverages = [];
    for (let i = period - 1; i < prices.length; i++) {
      const sum = prices.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      movingAverages.push(sum / period);
    }

    return movingAverages;
  }

  /**
   * Calculate percentage change
   */
  static calculatePercentageChange(oldValue, newValue) {
    if (!oldValue || oldValue === 0) return 0;
    return ((newValue - oldValue) / oldValue) * 100;
  }

  /**
   * Calculate compound annual growth rate (CAGR)
   */
  static calculateCAGR(beginningValue, endingValue, periods) {
    if (!beginningValue || !endingValue || !periods || beginningValue <= 0 || periods <= 0) {
      return 0;
    }
    
    return (Math.pow(endingValue / beginningValue, 1 / periods) - 1) * 100;
  }

  /**
   * Validate input values for calculations
   */
  static validateCalculationInputs(values) {
    const errors = [];
    
    Object.keys(values).forEach(key => {
      const value = values[key];
      if (value === null || value === undefined || value === '') {
        errors.push(`${key} is required`);
      } else if (isNaN(parseFloat(value))) {
        errors.push(`${key} must be a valid number`);
      } else if (parseFloat(value) < 0) {
        errors.push(`${key} must be positive`);
      }
    });
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}