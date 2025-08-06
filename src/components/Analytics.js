/**
 * Analytics Component
 * Handles portfolio analytics, charts, and performance analysis
 */
import { FinancialCalculations } from '../utils/calculations.js';
import { DataFormatters } from '../utils/formatters.js';

export class Analytics {
  constructor(portfolio) {
    this.portfolio = portfolio;
    this.charts = {};
  }

  /**
   * Render all analytics
   */
  render() {
    this.renderPortfolioSummary();
    this.renderTopPerformers();
    this.renderRiskAnalysis();
    this.renderSectorPerformanceChart();
  }

  /**
   * Render portfolio summary
   */
  renderPortfolioSummary() {
    const container = document.getElementById('portfolio-summary');
    if (!container) return;

    const metrics = FinancialCalculations.calculatePortfolioMetrics(this.portfolio.holdings);
    const sectorAllocation = FinancialCalculations.calculateSectorAllocation(this.portfolio.holdings);

    container.innerHTML = `
      <div class="summary-grid">
        <div class="summary-item">
          <h4>Portfolio Value</h4>
          <span class="summary-value">${DataFormatters.formatCurrency(metrics.totalValue)}</span>
        </div>
        <div class="summary-item">
          <h4>Total Return</h4>
          <span class="summary-value ${parseFloat(metrics.totalReturn) >= 0 ? 'positive' : 'negative'}">
            ${DataFormatters.formatPercentage(metrics.totalReturn)}
          </span>
        </div>
        <div class="summary-item">
          <h4>Total P&L</h4>
          <span class="summary-value ${parseFloat(metrics.totalPnL) >= 0 ? 'positive' : 'negative'}">
            ${DataFormatters.formatCurrency(metrics.totalPnL)}
          </span>
        </div>
        <div class="summary-item">
          <h4>Holdings Count</h4>
          <span class="summary-value">${metrics.holdingsCount}</span>
        </div>
        <div class="summary-item">
          <h4>Sectors</h4>
          <span class="summary-value">${sectorAllocation.sectorsCount}</span>
        </div>
        <div class="summary-item">
          <h4>Average Position</h4>
          <span class="summary-value">${DataFormatters.formatCurrency(metrics.avgValue)}</span>
        </div>
      </div>
    `;
  }

  /**
   * Render top performers section
   */
  renderTopPerformers() {
    const container = document.getElementById('top-performers');
    if (!container) return;

    const performers = FinancialCalculations.calculateTopPerformers(this.portfolio.holdings);
    let html = '';
    
    if (performers.topGainers.length > 0) {
      html += '<div class="performers-section">';
      html += '<h4 class="section-title">🚀 Top Gainers</h4>';
      html += '<div class="performers-list">';
      
      performers.topGainers.forEach(stock => {
        const metrics = FinancialCalculations.calculateHoldingMetrics(stock);
        html += `
          <div class="performer-item positive">
            <div class="performer-info">
              <span class="performer-symbol">${DataFormatters.formatSymbol(stock.symbol)}</span>
              <span class="performer-name">${DataFormatters.formatCompanyName(stock.securityName, 25)}</span>
            </div>
            <div class="performer-metrics">
              <span class="performer-return">${DataFormatters.formatPercentage(metrics.pnlPercent)}</span>
              <span class="performer-pnl">${DataFormatters.formatCurrency(metrics.pnl)}</span>
            </div>
          </div>
        `;
      });
      
      html += '</div></div>';
    }
    
    if (performers.topLosers.length > 0) {
      html += '<div class="performers-section">';
      html += '<h4 class="section-title">📉 Top Losers</h4>';
      html += '<div class="performers-list">';
      
      performers.topLosers.forEach(stock => {
        const metrics = FinancialCalculations.calculateHoldingMetrics(stock);
        html += `
          <div class="performer-item negative">
            <div class="performer-info">
              <span class="performer-symbol">${DataFormatters.formatSymbol(stock.symbol)}</span>
              <span class="performer-name">${DataFormatters.formatCompanyName(stock.securityName, 25)}</span>
            </div>
            <div class="performer-metrics">
              <span class="performer-return">${DataFormatters.formatPercentage(metrics.pnlPercent)}</span>
              <span class="performer-pnl">${DataFormatters.formatCurrency(metrics.pnl)}</span>
            </div>
          </div>
        `;
      });
      
      html += '</div></div>';
    }
    
    if (html === '') {
      html = `
        <div class="empty-state">
          <p>No performance data available</p>
          <small>Add some holdings to see performance analytics</small>
        </div>
      `;
    }
    
    container.innerHTML = html;
  }

  /**
   * Render risk analysis
   */
  renderRiskAnalysis() {
    const container = document.getElementById('risk-analysis');
    if (!container) return;

    if (this.portfolio.holdings.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>No risk data available</p>
          <small>Add some holdings to see risk analysis</small>
        </div>
      `;
      return;
    }

    const riskMetrics = FinancialCalculations.calculateRiskMetrics(this.portfolio.holdings);

    container.innerHTML = `
      <div class="risk-analysis-grid">
        <div class="risk-item">
          <div class="risk-header">
            <h5>📊 Sector Concentration</h5>
            ${riskMetrics.concentrationRisk.isConcentrated ? '⚠️' : '✅'}
          </div>
          <div class="risk-details">
            <p>Largest allocation: <strong>${riskMetrics.concentrationRisk.maxSectorAllocation}%</strong> in ${riskMetrics.concentrationRisk.maxSector}</p>
            <span class="risk-status ${riskMetrics.concentrationRisk.isConcentrated ? 'warning' : 'good'}">
              ${riskMetrics.concentrationRisk.isConcentrated ? 'High Concentration' : 'Well Diversified'}
            </span>
          </div>
        </div>

        <div class="risk-item">
          <div class="risk-header">
            <h5>🛡️ Stop Loss Coverage</h5>
            ${riskMetrics.stopLossMetrics.isWellProtected ? '✅' : '⚠️'}
          </div>
          <div class="risk-details">
            <p>Coverage: <strong>${riskMetrics.stopLossMetrics.coverage}%</strong> (${riskMetrics.stopLossMetrics.coveredHoldings}/${riskMetrics.stopLossMetrics.totalHoldings})</p>
            <span class="risk-status ${riskMetrics.stopLossMetrics.isWellProtected ? 'good' : 'warning'}">
              ${riskMetrics.stopLossMetrics.isWellProtected ? 'Well Protected' : 'Needs Improvement'}
            </span>
          </div>
        </div>

        <div class="risk-item">
          <div class="risk-header">
            <h5>📈 Position Sizing</h5>
            ${riskMetrics.positionSizing.isOverConcentrated ? '⚠️' : '✅'}
          </div>
          <div class="risk-details">
            <p>Max position: <strong>${riskMetrics.positionSizing.maxPosition}%</strong> | Avg: <strong>${riskMetrics.positionSizing.avgPosition}%</strong></p>
            <span class="risk-status ${riskMetrics.positionSizing.isOverConcentrated ? 'warning' : 'good'}">
              ${riskMetrics.positionSizing.isOverConcentrated ? 'Over Concentrated' : 'Well Balanced'}
            </span>
          </div>
        </div>

        <div class="risk-item">
          <div class="risk-header">
            <h5>🎯 Diversification</h5>
            ${riskMetrics.diversification.isWellDiversified ? '✅' : '⚠️'}
          </div>
          <div class="risk-details">
            <p><strong>${riskMetrics.diversification.sectorsCount}</strong> sectors, <strong>${riskMetrics.diversification.holdingsCount}</strong> holdings</p>
            <span class="risk-status ${riskMetrics.diversification.isWellDiversified ? 'good' : 'warning'}">
              ${riskMetrics.diversification.isWellDiversified ? 'Well Diversified' : 'Limited Diversity'}
            </span>
          </div>
        </div>
      </div>
    `;

    // Add recommendations
    this.addRiskRecommendations(container, riskMetrics);
  }

  /**
   * Add risk recommendations
   */
  addRiskRecommendations(container, riskMetrics) {
    const recommendations = [];

    if (riskMetrics.concentrationRisk.isConcentrated) {
      recommendations.push('Consider reducing allocation in ' + riskMetrics.concentrationRisk.maxSector + ' sector');
    }

    if (!riskMetrics.stopLossMetrics.isWellProtected) {
      recommendations.push('Add stop losses to more holdings for better risk management');
    }

    if (riskMetrics.positionSizing.isOverConcentrated) {
      recommendations.push('Consider reducing position sizes to improve risk distribution');
    }

    if (!riskMetrics.diversification.isWellDiversified) {
      if (riskMetrics.diversification.sectorsCount < 3) {
        recommendations.push('Consider diversifying across more sectors');
      }
      if (riskMetrics.diversification.holdingsCount < 5) {
        recommendations.push('Consider adding more holdings to improve diversification');
      }
    }

    if (recommendations.length > 0) {
      container.innerHTML += `
        <div class="risk-recommendations">
          <h5>💡 Risk Management Recommendations:</h5>
          <ul>
            ${recommendations.map(rec => `<li>${rec}</li>`).join('')}
          </ul>
        </div>
      `;
    }
  }

  /**
   * Render sector performance chart
   */
  renderSectorPerformanceChart() {
    const container = document.getElementById('sector-performance-chart');
    if (!container || this.portfolio.holdings.length === 0) {
      if (container) {
        container.innerHTML = `
          <div class="empty-state">
            <p>No data for sector chart</p>
            <small>Add holdings to see sector performance</small>
          </div>
        `;
      }
      return;
    }

    // Calculate sector performance
    const sectorData = this.calculateSectorPerformance();
    
    // For now, show a simple table view
    // TODO: Implement Chart.js integration
    let html = '<div class="sector-performance-table">';
    html += '<h4>📊 Sector Performance</h4>';
    html += '<table class="performance-table">';
    html += '<thead><tr><th>Sector</th><th>Value</th><th>Allocation</th><th>P&L</th><th>Return</th></tr></thead>';
    html += '<tbody>';

    sectorData.forEach(sector => {
      html += `
        <tr>
          <td><strong>${DataFormatters.formatSector(sector.name)}</strong></td>
          <td>${DataFormatters.formatCurrency(sector.value)}</td>
          <td>${DataFormatters.formatPercentage(sector.allocation)}</td>
          <td class="${sector.pnl >= 0 ? 'positive' : 'negative'}">${DataFormatters.formatCurrency(sector.pnl)}</td>
          <td class="${sector.returnPercent >= 0 ? 'positive' : 'negative'}">${DataFormatters.formatPercentage(sector.returnPercent)}</td>
        </tr>
      `;
    });

    html += '</tbody></table></div>';
    container.innerHTML = html;
  }

  /**
   * Calculate sector performance data
   */
  calculateSectorPerformance() {
    const sectorTotals = {};
    const metrics = FinancialCalculations.calculatePortfolioMetrics(this.portfolio.holdings);
    const totalValue = parseFloat(metrics.totalValue);

    this.portfolio.holdings.forEach(holding => {
      const sector = holding.sector || 'Others';
      const holdingMetrics = FinancialCalculations.calculateHoldingMetrics(holding);
      
      if (!sectorTotals[sector]) {
        sectorTotals[sector] = {
          name: sector,
          value: 0,
          invested: 0,
          pnl: 0,
          holdings: 0
        };
      }

      sectorTotals[sector].value += parseFloat(holdingMetrics.currentValue);
      sectorTotals[sector].invested += parseFloat(holdingMetrics.investedValue);
      sectorTotals[sector].pnl += parseFloat(holdingMetrics.pnl);
      sectorTotals[sector].holdings += 1;
    });

    return Object.values(sectorTotals).map(sector => ({
      ...sector,
      allocation: totalValue > 0 ? (sector.value / totalValue) * 100 : 0,
      returnPercent: sector.invested > 0 ? (sector.pnl / sector.invested) * 100 : 0
    })).sort((a, b) => b.value - a.value);
  }

  /**
   * Update analytics display
   */
  update() {
    this.render();
  }

  /**
   * Export analytics data
   */
  export() {
    const metrics = FinancialCalculations.calculatePortfolioMetrics(this.portfolio.holdings);
    const performers = FinancialCalculations.calculateTopPerformers(this.portfolio.holdings);
    const riskMetrics = FinancialCalculations.calculateRiskMetrics(this.portfolio.holdings);
    const sectorData = this.calculateSectorPerformance();

    return {
      portfolioMetrics: metrics,
      topPerformers: performers,
      riskAnalysis: riskMetrics,
      sectorPerformance: sectorData,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get portfolio health score
   */
  getPortfolioHealthScore() {
    if (this.portfolio.holdings.length === 0) {
      return { score: 0, grade: 'N/A', factors: [] };
    }

    const riskMetrics = FinancialCalculations.calculateRiskMetrics(this.portfolio.holdings);
    let score = 100;
    const factors = [];

    // Diversification (30 points)
    if (!riskMetrics.diversification.isWellDiversified) {
      score -= 30;
      factors.push('Limited diversification');
    }

    // Concentration risk (25 points)
    if (riskMetrics.concentrationRisk.isConcentrated) {
      score -= 25;
      factors.push('High sector concentration');
    }

    // Position sizing (20 points)
    if (riskMetrics.positionSizing.isOverConcentrated) {
      score -= 20;
      factors.push('Over-concentrated positions');
    }

    // Stop loss coverage (25 points)
    if (!riskMetrics.stopLossMetrics.isWellProtected) {
      const coverageScore = parseFloat(riskMetrics.stopLossMetrics.coverage);
      const deduction = Math.max(0, 25 - (coverageScore / 4)); // Proportional deduction
      score -= deduction;
      factors.push('Insufficient stop loss coverage');
    }

    score = Math.max(0, Math.round(score));

    let grade;
    if (score >= 90) grade = 'A';
    else if (score >= 80) grade = 'B';
    else if (score >= 70) grade = 'C';
    else if (score >= 60) grade = 'D';
    else grade = 'F';

    return { score, grade, factors };
  }
}