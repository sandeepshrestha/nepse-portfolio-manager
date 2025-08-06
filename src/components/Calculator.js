/**
 * Calculator Component
 * Handles position sizing and risk/reward calculations
 */
import { FinancialCalculations } from '../utils/calculations.js';
import { DataFormatters } from '../utils/formatters.js';

export class Calculator {
  constructor() {
    this.initializeEventListeners();
  }

  /**
   * Initialize calculator event listeners
   */
  initializeEventListeners() {
    // Position size calculator
    const calculatePositionBtn = document.getElementById('calculate-position');
    if (calculatePositionBtn) {
      calculatePositionBtn.addEventListener('click', () => this.calculatePosition());
    }

    // Risk/reward calculator
    const calculateRRBtn = document.getElementById('calculate-rr');
    if (calculateRRBtn) {
      calculateRRBtn.addEventListener('click', () => this.calculateRiskReward());
    }

    // Real-time updates for position calculator
    this.setupRealTimeUpdates();
  }

  /**
   * Set up real-time calculation updates
   */
  setupRealTimeUpdates() {
    const positionInputs = [
      'portfolio-value',
      'risk-percent',
      'entry-price',
      'stop-loss-calc'
    ];

    const rrInputs = [
      'rr-entry',
      'rr-stop',
      'rr-target'
    ];

    // Add input event listeners for real-time updates
    positionInputs.forEach(id => {
      const input = document.getElementById(id);
      if (input) {
        input.addEventListener('input', () => {
          if (this.arePositionInputsValid()) {
            this.calculatePosition();
          }
        });
      }
    });

    rrInputs.forEach(id => {
      const input = document.getElementById(id);
      if (input) {
        input.addEventListener('input', () => {
          if (this.areRiskRewardInputsValid()) {
            this.calculateRiskReward();
          }
        });
      }
    });
  }

  /**
   * Check if position calculator inputs are valid
   */
  arePositionInputsValid() {
    const portfolioValue = parseFloat(document.getElementById('portfolio-value')?.value || 0);
    const riskPercent = parseFloat(document.getElementById('risk-percent')?.value || 0);
    const entryPrice = parseFloat(document.getElementById('entry-price')?.value || 0);
    const stopLoss = parseFloat(document.getElementById('stop-loss-calc')?.value || 0);

    return portfolioValue > 0 && riskPercent > 0 && entryPrice > 0 && stopLoss > 0;
  }

  /**
   * Check if risk/reward calculator inputs are valid
   */
  areRiskRewardInputsValid() {
    const entryPrice = parseFloat(document.getElementById('rr-entry')?.value || 0);
    const stopLoss = parseFloat(document.getElementById('rr-stop')?.value || 0);
    const targetPrice = parseFloat(document.getElementById('rr-target')?.value || 0);

    return entryPrice > 0 && stopLoss > 0 && targetPrice > 0;
  }

  /**
   * Calculate position size
   */
  calculatePosition() {
    const portfolioValue = parseFloat(document.getElementById('portfolio-value')?.value || 0);
    const riskPercent = parseFloat(document.getElementById('risk-percent')?.value || 0);
    const entryPrice = parseFloat(document.getElementById('entry-price')?.value || 0);
    const stopLoss = parseFloat(document.getElementById('stop-loss-calc')?.value || 0);

    const resultContainer = document.getElementById('position-result');
    if (!resultContainer) return;

    // Validate inputs
    const validation = FinancialCalculations.validateCalculationInputs({
      portfolioValue,
      riskPercent,
      entryPrice,
      stopLoss
    });

    if (!validation.isValid) {
      resultContainer.innerHTML = `
        <div class="calculation-error">
          <h4>❌ Validation Errors</h4>
          <ul>
            ${validation.errors.map(error => `<li>${error}</li>`).join('')}
          </ul>
        </div>
      `;
      return;
    }

    // Additional business logic validation
    const businessValidation = this.validatePositionInputs(portfolioValue, riskPercent, entryPrice, stopLoss);
    if (!businessValidation.isValid) {
      resultContainer.innerHTML = `
        <div class="calculation-warning">
          <h4>⚠️ Warning</h4>
          <ul>
            ${businessValidation.warnings.map(warning => `<li>${warning}</li>`).join('')}
          </ul>
        </div>
      `;
    }

    const result = FinancialCalculations.calculatePositionSize(
      portfolioValue,
      riskPercent,
      entryPrice,
      stopLoss
    );

    if (!result) {
      resultContainer.innerHTML = `
        <div class="calculation-error">
          <h4>❌ Calculation Error</h4>
          <p>Unable to calculate position size with the given parameters.</p>
        </div>
      `;
      return;
    }

    // Calculate additional metrics
    const positionValue = parseFloat(result.totalCost);
    const portfolioAllocation = (positionValue / portfolioValue) * 100;
    const riskRewardRatio = Math.abs(entryPrice - stopLoss) > 0 ? 
      Math.abs(entryPrice - stopLoss) / Math.abs(entryPrice - stopLoss) : 0;

    resultContainer.innerHTML = `
      <div class="calculation-success">
        <h4>📊 Position Size Results</h4>
        <div class="result-grid">
          <div class="result-item">
            <span class="result-label">Recommended Shares:</span>
            <span class="result-value">${parseInt(result.shares).toLocaleString()}</span>
          </div>
          <div class="result-item">
            <span class="result-label">Total Investment:</span>
            <span class="result-value">${DataFormatters.formatCurrency(result.totalCost)}</span>
          </div>
          <div class="result-item">
            <span class="result-label">Portfolio Allocation:</span>
            <span class="result-value">${DataFormatters.formatPercentage(portfolioAllocation)}</span>
          </div>
          <div class="result-item">
            <span class="result-label">Maximum Loss:</span>
            <span class="result-value text-danger">${DataFormatters.formatCurrency(result.maxLoss)}</span>
          </div>
          <div class="result-item">
            <span class="result-label">Risk per Share:</span>
            <span class="result-value">${DataFormatters.formatCurrency(result.riskPerShare)}</span>
          </div>
          <div class="result-item">
            <span class="result-label">Risk Amount:</span>
            <span class="result-value">${DataFormatters.formatCurrency(result.riskAmount)}</span>
          </div>
        </div>
      </div>
    `;

    // Add recommendations
    this.addPositionRecommendations(resultContainer, portfolioAllocation, riskPercent);
  }

  /**
   * Add position sizing recommendations
   */
  addPositionRecommendations(container, allocation, riskPercent) {
    const recommendations = [];

    if (allocation > 20) {
      recommendations.push('Consider reducing position size - over 20% in single stock');
    }
    if (riskPercent > 5) {
      recommendations.push('High risk percentage - consider reducing to 2-5%');
    }
    if (allocation < 1) {
      recommendations.push('Very small position - consider if transaction costs are worthwhile');
    }

    if (recommendations.length > 0) {
      container.innerHTML += `
        <div class="calculation-recommendations">
          <h5>💡 Recommendations:</h5>
          <ul>
            ${recommendations.map(rec => `<li>${rec}</li>`).join('')}
          </ul>
        </div>
      `;
    }
  }

  /**
   * Validate position inputs with business logic
   */
  validatePositionInputs(portfolioValue, riskPercent, entryPrice, stopLoss) {
    const warnings = [];

    if (riskPercent > 10) {
      warnings.push('Risk percentage is very high (>10%)');
    }
    if (Math.abs(entryPrice - stopLoss) / entryPrice * 100 < 2) {
      warnings.push('Stop loss is very close to entry price (<2%)');
    }
    if (Math.abs(entryPrice - stopLoss) / entryPrice * 100 > 20) {
      warnings.push('Stop loss is very far from entry price (>20%)');
    }

    return {
      isValid: warnings.length === 0,
      warnings
    };
  }

  /**
   * Calculate risk reward ratio
   */
  calculateRiskReward() {
    const entryPrice = parseFloat(document.getElementById('rr-entry')?.value || 0);
    const stopLoss = parseFloat(document.getElementById('rr-stop')?.value || 0);
    const targetPrice = parseFloat(document.getElementById('rr-target')?.value || 0);

    const resultContainer = document.getElementById('rr-result');
    if (!resultContainer) return;

    // Validate inputs
    const validation = FinancialCalculations.validateCalculationInputs({
      entryPrice,
      stopLoss,
      targetPrice
    });

    if (!validation.isValid) {
      resultContainer.innerHTML = `
        <div class="calculation-error">
          <h4>❌ Validation Errors</h4>
          <ul>
            ${validation.errors.map(error => `<li>${error}</li>`).join('')}
          </ul>
        </div>
      `;
      return;
    }

    // Business logic validation
    const businessValidation = this.validateRiskRewardInputs(entryPrice, stopLoss, targetPrice);
    if (!businessValidation.isValid) {
      resultContainer.innerHTML = `
        <div class="calculation-warning">
          <h4>⚠️ Warning</h4>
          <ul>
            ${businessValidation.warnings.map(warning => `<li>${warning}</li>`).join('')}
          </ul>
        </div>
      `;
    }

    const result = FinancialCalculations.calculateRiskReward(entryPrice, stopLoss, targetPrice);

    if (!result) {
      resultContainer.innerHTML = `
        <div class="calculation-error">
          <h4>❌ Calculation Error</h4>
          <p>Unable to calculate risk/reward ratio with the given parameters.</p>
        </div>
      `;
      return;
    }

    const ratioClass = parseFloat(result.ratio) >= 2 ? 'success' : 
                      parseFloat(result.ratio) >= 1.5 ? 'warning' : 'error';

    resultContainer.innerHTML = `
      <div class="calculation-${ratioClass}">
        <h4>📈 Risk/Reward Analysis</h4>
        <div class="result-grid">
          <div class="result-item highlight">
            <span class="result-label">Risk/Reward Ratio:</span>
            <span class="result-value">1:${result.ratio} ${result.isGoodRatio ? '✅' : '⚠️'}</span>
          </div>
          <div class="result-item">
            <span class="result-label">Risk Amount:</span>
            <span class="result-value text-danger">${DataFormatters.formatCurrency(result.risk)}</span>
          </div>
          <div class="result-item">
            <span class="result-label">Risk Percentage:</span>
            <span class="result-value text-danger">${DataFormatters.formatPercentage(result.lossPercent)}</span>
          </div>
          <div class="result-item">
            <span class="result-label">Reward Potential:</span>
            <span class="result-value text-success">${DataFormatters.formatCurrency(result.reward)}</span>
          </div>
          <div class="result-item">
            <span class="result-label">Reward Percentage:</span>
            <span class="result-value text-success">${DataFormatters.formatPercentage(result.gainPercent)}</span>
          </div>
          <div class="result-item">
            <span class="result-label">Recommendation:</span>
            <span class="result-value">${result.isGoodRatio ? '✅ Good trade setup' : '⚠️ Consider better R:R'}</span>
          </div>
        </div>
      </div>
    `;

    // Add detailed analysis
    this.addRiskRewardAnalysis(resultContainer, result);
  }

  /**
   * Add risk/reward analysis
   */
  addRiskRewardAnalysis(container, result) {
    const ratio = parseFloat(result.ratio);
    const analysis = [];

    if (ratio >= 3) {
      analysis.push('Excellent risk/reward ratio - very attractive trade setup');
    } else if (ratio >= 2) {
      analysis.push('Good risk/reward ratio - meets minimum trading criteria');
    } else if (ratio >= 1.5) {
      analysis.push('Acceptable risk/reward ratio - consider other factors');
    } else if (ratio >= 1) {
      analysis.push('Poor risk/reward ratio - risk equals or exceeds reward');
    } else {
      analysis.push('Very poor setup - risk is higher than potential reward');
    }

    if (parseFloat(result.lossPercent) > 15) {
      analysis.push('High risk percentage - consider tighter stop loss');
    }

    container.innerHTML += `
      <div class="calculation-analysis">
        <h5>📊 Analysis:</h5>
        <ul>
          ${analysis.map(point => `<li>${point}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  /**
   * Validate risk/reward inputs
   */
  validateRiskRewardInputs(entryPrice, stopLoss, targetPrice) {
    const warnings = [];

    // Check if stop loss is on the correct side
    if (entryPrice > stopLoss && targetPrice < entryPrice) {
      warnings.push('Target price should be higher than entry for long positions');
    }
    if (entryPrice < stopLoss && targetPrice > entryPrice) {
      warnings.push('Target price should be lower than entry for short positions');
    }

    const riskPercent = Math.abs(entryPrice - stopLoss) / entryPrice * 100;
    if (riskPercent > 20) {
      warnings.push('Stop loss is very wide (>20% from entry)');
    }
    if (riskPercent < 1) {
      warnings.push('Stop loss is very tight (<1% from entry)');
    }

    return {
      isValid: warnings.length === 0,
      warnings
    };
  }

  /**
   * Clear all calculator results
   */
  clearResults() {
    const positionResult = document.getElementById('position-result');
    const rrResult = document.getElementById('rr-result');

    if (positionResult) positionResult.innerHTML = '';
    if (rrResult) rrResult.innerHTML = '';
  }

  /**
   * Get calculator presets
   */
  getPresets() {
    return {
      conservative: {
        riskPercent: 1,
        description: 'Conservative (1% risk)'
      },
      moderate: {
        riskPercent: 2,
        description: 'Moderate (2% risk)'
      },
      aggressive: {
        riskPercent: 5,
        description: 'Aggressive (5% risk)'
      }
    };
  }

  /**
   * Apply preset
   */
  applyPreset(presetName) {
    const presets = this.getPresets();
    const preset = presets[presetName];

    if (preset && document.getElementById('risk-percent')) {
      document.getElementById('risk-percent').value = preset.riskPercent;
      
      if (this.arePositionInputsValid()) {
        this.calculatePosition();
      }
    }
  }
}