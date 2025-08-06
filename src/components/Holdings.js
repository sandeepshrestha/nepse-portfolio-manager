/**
 * Holdings Component
 * Handles holdings table rendering and interactions
 */
import { FinancialCalculations } from '../utils/calculations.js';
import { DataFormatters } from '../utils/formatters.js';

export class Holdings {
  constructor(portfolio) {
    this.portfolio = portfolio;
  }

  /**
   * Render holdings table
   */
  render() {
    const tbody = document.getElementById('holdings-tbody');
    if (!tbody) return;

    if (this.portfolio.holdings.length === 0) {
      tbody.innerHTML = this.renderEmptyState();
      return;
    }

    tbody.innerHTML = this.portfolio.holdings.map((holding, index) => {
      return this.renderHoldingRow(holding, index);
    }).join('');
  }

  /**
   * Render empty state
   */
  renderEmptyState() {
    return `
      <tr>
        <td colspan="12" class="text-center" style="padding: 2rem; color: var(--color-text-secondary);">
          No holdings added yet. Click "Add New Holding" to get started.
        </td>
      </tr>
    `;
  }

  /**
   * Render individual holding row
   */
  renderHoldingRow(holding, index) {
    const metrics = FinancialCalculations.calculateHoldingMetrics(holding);
    const priceChange = DataFormatters.formatPriceChange(holding.change, holding.changePercent);
    
    return `
      <tr>
        <td class="symbol-cell">${DataFormatters.formatSymbol(holding.symbol)}</td>
        <td class="company-cell">${DataFormatters.formatCompanyName(holding.securityName)}</td>
        <td>${DataFormatters.formatSector(holding.sector)}</td>
        <td class="text-center">${holding.quantity.toLocaleString()}</td>
        <td>${DataFormatters.formatCurrency(holding.buyPrice)}</td>
        <td class="${priceChange.class}">${DataFormatters.formatCurrency(holding.currentPrice)}</td>
        <td>${DataFormatters.formatCurrency(metrics.currentValue)}</td>
        <td class="${metrics.isProfit ? 'positive' : (metrics.isLoss ? 'negative' : 'neutral')}">
          ${DataFormatters.formatCurrency(metrics.pnl)}
        </td>
        <td class="${metrics.isProfit ? 'positive' : (metrics.isLoss ? 'negative' : 'neutral')}">
          ${DataFormatters.formatPercentage(metrics.pnlPercent)}
        </td>
        <td>${holding.stopLoss ? DataFormatters.formatCurrency(holding.stopLoss) : '-'}</td>
        <td>${holding.targetPrice ? DataFormatters.formatCurrency(holding.targetPrice) : '-'}</td>
        <td>
          <button class="btn btn--small btn--secondary" onclick="portfolio.editHolding(${index})">Edit</button>
          <button class="btn btn--small btn--danger" onclick="portfolio.deleteHolding(${index})" style="margin-left: 0.5rem;">Delete</button>
        </td>
      </tr>
    `;
  }

  /**
   * Update holdings display
   */
  update() {
    this.render();
  }

  /**
   * Get holdings summary
   */
  getSummary() {
    const metrics = FinancialCalculations.calculatePortfolioMetrics(this.portfolio.holdings);
    
    return {
      totalHoldings: this.portfolio.holdings.length,
      totalValue: metrics.totalValue,
      totalPnL: metrics.totalPnL,
      totalReturn: metrics.totalReturn,
      bestPerformer: this.getBestPerformer(),
      worstPerformer: this.getWorstPerformer()
    };
  }

  /**
   * Get best performing holding
   */
  getBestPerformer() {
    if (this.portfolio.holdings.length === 0) return null;

    return this.portfolio.holdings.reduce((best, holding) => {
      const currentMetrics = FinancialCalculations.calculateHoldingMetrics(holding);
      const bestMetrics = best ? FinancialCalculations.calculateHoldingMetrics(best) : { pnlPercent: -Infinity };
      
      return parseFloat(currentMetrics.pnlPercent) > parseFloat(bestMetrics.pnlPercent) ? holding : best;
    }, null);
  }

  /**
   * Get worst performing holding
   */
  getWorstPerformer() {
    if (this.portfolio.holdings.length === 0) return null;

    return this.portfolio.holdings.reduce((worst, holding) => {
      const currentMetrics = FinancialCalculations.calculateHoldingMetrics(holding);
      const worstMetrics = worst ? FinancialCalculations.calculateHoldingMetrics(worst) : { pnlPercent: Infinity };
      
      return parseFloat(currentMetrics.pnlPercent) < parseFloat(worstMetrics.pnlPercent) ? holding : worst;
    }, null);
  }

  /**
   * Export holdings data
   */
  export() {
    return {
      holdings: this.portfolio.holdings,
      summary: this.getSummary(),
      exportDate: new Date().toISOString()
    };
  }
}