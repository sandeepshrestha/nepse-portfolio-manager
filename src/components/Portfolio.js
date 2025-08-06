/**
 * Portfolio Component
 * Main portfolio management class that orchestrates all portfolio operations
 */
import { FinancialCalculations } from '../utils/calculations.js';
import { DataFormatters } from '../utils/formatters.js';

export class Portfolio {
  constructor(nepseAPI, priceUpdater) {
    this.nepseAPI = nepseAPI;
    this.priceUpdater = priceUpdater;
    this.holdings = [];
    this.watchlist = [];
    this.charts = {};
    
    this.initializeEventListeners();
  }

  /**
   * Initialize event listeners for portfolio interactions
   */
  initializeEventListeners() {
    // Tab navigation
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('nav-tab')) {
        this.switchTab(e.target.dataset.tab);
      }
    });

    // Add holding modal
    const addHoldingBtn = document.getElementById('add-holding-btn');
    if (addHoldingBtn) {
      addHoldingBtn.addEventListener('click', () => this.showAddHoldingModal());
    }

    // Add to watchlist modal
    const addWatchlistBtn = document.getElementById('add-watchlist-btn');
    if (addWatchlistBtn) {
      addWatchlistBtn.addEventListener('click', () => this.showAddWatchlistModal());
    }

    // Modal close events
    this.initializeModalEvents();

    // Calculator events
    this.initializeCalculatorEvents();
  }

  /**
   * Initialize modal event listeners
   */
  initializeModalEvents() {
    // Holding modal
    const holdingModal = document.getElementById('holding-modal');
    const holdingForm = document.getElementById('holding-form');
    const closeModal = document.getElementById('close-modal');
    const cancelModal = document.getElementById('cancel-modal');

    if (closeModal) closeModal.addEventListener('click', () => this.hideModal('holding-modal'));
    if (cancelModal) cancelModal.addEventListener('click', () => this.hideModal('holding-modal'));
    if (holdingForm) holdingForm.addEventListener('submit', (e) => this.handleHoldingSubmit(e));

    // Watchlist modal
    const watchlistModal = document.getElementById('watchlist-modal');
    const watchlistForm = document.getElementById('watchlist-form');
    const closeWatchlistModal = document.getElementById('close-watchlist-modal');
    const cancelWatchlistModal = document.getElementById('cancel-watchlist-modal');

    if (closeWatchlistModal) closeWatchlistModal.addEventListener('click', () => this.hideModal('watchlist-modal'));
    if (cancelWatchlistModal) cancelWatchlistModal.addEventListener('click', () => this.hideModal('watchlist-modal'));
    if (watchlistForm) watchlistForm.addEventListener('submit', (e) => this.handleWatchlistSubmit(e));

    // Close modals when clicking outside
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal')) {
        this.hideModal(e.target.id);
      }
    });
  }

  /**
   * Initialize calculator event listeners
   */
  initializeCalculatorEvents() {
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
  }

  /**
   * Switch between tabs
   */
  switchTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(tab => {
      tab.classList.remove('active');
    });

    // Remove active class from all nav tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.classList.remove('active');
    });

    // Show selected tab content
    const targetTab = document.getElementById(`${tabName}-tab`);
    if (targetTab) {
      targetTab.classList.add('active');
    }

    // Add active class to clicked nav tab
    const targetNavTab = document.querySelector(`[data-tab="${tabName}"]`);
    if (targetNavTab) {
      targetNavTab.classList.add('active');
    }

    // Refresh content for the active tab
    this.refreshTabContent(tabName);
  }

  /**
   * Refresh content for specific tab
   */
  refreshTabContent(tabName) {
    switch (tabName) {
      case 'overview':
        this.updateDashboard();
        break;
      case 'holdings':
        this.renderHoldings();
        break;
      case 'watchlist':
        this.renderWatchlist();
        break;
      case 'analytics':
        this.renderAnalytics();
        break;
    }
  }

  /**
   * Update main dashboard overview
   */
  updateDashboard() {
    const metrics = FinancialCalculations.calculatePortfolioMetrics(this.holdings);
    
    // Update overview cards
    this.updateElement('total-value', DataFormatters.formatCurrency(metrics.totalValue));
    this.updateElement('total-pnl', DataFormatters.formatCurrency(metrics.totalPnL));
    this.updateElement('total-return', DataFormatters.formatPercentage(metrics.totalReturn));
    this.updateElement('holdings-count', metrics.holdingsCount.toString());

    // Apply color coding to P&L
    const pnlElement = document.getElementById('total-pnl');
    if (pnlElement) {
      const pnlValue = parseFloat(metrics.totalPnL);
      pnlElement.className = `metric-value ${pnlValue >= 0 ? 'positive' : 'negative'}`;
    }

    // Apply color coding to return percentage
    const returnElement = document.getElementById('total-return');
    if (returnElement) {
      const returnValue = parseFloat(metrics.totalReturn);
      returnElement.className = `metric-value ${returnValue >= 0 ? 'positive' : 'negative'}`;
    }

    // Update charts
    this.renderSectorChart();
    this.renderPerformanceChart();
  }

  /**
   * Render holdings table
   */
  renderHoldings() {
    const tbody = document.getElementById('holdings-tbody');
    if (!tbody) return;

    if (this.holdings.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="12" class="text-center" style="padding: 2rem; color: var(--color-text-secondary);">
            No holdings added yet. Click "Add New Holding" to get started.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = this.holdings.map((holding, index) => {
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
    }).join('');
  }

  /**
   * Render watchlist
   */
  renderWatchlist() {
    const container = document.getElementById('watchlist-grid');
    if (!container) return;

    if (this.watchlist.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: var(--color-text-secondary);">
          <h3>No stocks in watchlist</h3>
          <p>Add stocks to your watchlist to monitor their performance.</p>
          <button class="btn btn--primary" onclick="portfolio.showAddWatchlistModal()">Add to Watchlist</button>
        </div>
      `;
      return;
    }

    container.innerHTML = this.watchlist.map((stock, index) => {
      const priceChange = DataFormatters.formatPriceChange(stock.change, stock.changePercent);
      
      return `
        <div class="watchlist-card">
          <div class="watchlist-symbol">${DataFormatters.formatSymbol(stock.symbol)}</div>
          <div class="watchlist-company">${DataFormatters.formatCompanyName(stock.securityName)}</div>
          <div class="watchlist-price">${DataFormatters.formatCurrency(stock.currentPrice)}</div>
          <div class="watchlist-change ${priceChange.class}">${priceChange.text}</div>
          <div class="watchlist-meta">
            <div class="watchlist-sector">${DataFormatters.formatSector(stock.sector)}</div>
            <div class="watchlist-actions">
              <button class="watchlist-action-btn" onclick="portfolio.addToPortfolioFromWatchlist(${index})" title="Add to Portfolio">📈</button>
              <button class="watchlist-action-btn" onclick="portfolio.removeFromWatchlist(${index})" title="Remove">🗑️</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * Render analytics
   */
  renderAnalytics() {
    const portfolioSummary = document.getElementById('portfolio-summary');
    const topPerformers = document.getElementById('top-performers');
    const riskAnalysis = document.getElementById('risk-analysis');

    if (!portfolioSummary || !topPerformers || !riskAnalysis) return;

    const metrics = FinancialCalculations.calculatePortfolioMetrics(this.holdings);
    const performers = FinancialCalculations.calculateTopPerformers(this.holdings);
    const riskMetrics = FinancialCalculations.calculateRiskMetrics(this.holdings);

    // Portfolio Summary
    portfolioSummary.innerHTML = `
      <div class="summary-item">
        <strong>Total Value:</strong> ${DataFormatters.formatCurrency(metrics.totalValue)}
      </div>
      <div class="summary-item">
        <strong>Total Return:</strong> 
        <span class="${parseFloat(metrics.totalReturn) >= 0 ? 'positive' : 'negative'}">
          ${DataFormatters.formatPercentage(metrics.totalReturn)}
        </span>
      </div>
      <div class="summary-item">
        <strong>Holdings Count:</strong> ${metrics.holdingsCount}
      </div>
      <div class="summary-item">
        <strong>Average Position:</strong> ${DataFormatters.formatCurrency(metrics.avgValue)}
      </div>
    `;

    // Top Performers
    let performersHTML = '';
    
    if (performers.topGainers.length > 0) {
      performersHTML += '<h4>Top Gainers</h4>';
      performers.topGainers.forEach(stock => {
        performersHTML += `
          <div class="performer-item positive">
            <span class="performer-symbol">${DataFormatters.formatSymbol(stock.symbol)}</span>
            <span class="performer-return">${DataFormatters.formatPercentage(stock.pnlPercent)}</span>
          </div>
        `;
      });
    }
    
    if (performers.topLosers.length > 0) {
      performersHTML += '<h4>Top Losers</h4>';
      performers.topLosers.forEach(stock => {
        performersHTML += `
          <div class="performer-item negative">
            <span class="performer-symbol">${DataFormatters.formatSymbol(stock.symbol)}</span>
            <span class="performer-return">${DataFormatters.formatPercentage(stock.pnlPercent)}</span>
          </div>
        `;
      });
    }
    
    if (performersHTML === '') {
      performersHTML = '<p>No performance data available</p>';
    }
    
    topPerformers.innerHTML = performersHTML;

    // Risk Analysis
    riskAnalysis.innerHTML = `
      <div class="risk-item">
        <strong>Sector Concentration:</strong> 
        ${riskMetrics.concentrationRisk.maxSectorAllocation}% in ${riskMetrics.concentrationRisk.maxSector}
        ${riskMetrics.concentrationRisk.isConcentrated ? ' ⚠️ High' : ' ✅ Good'}
      </div>
      <div class="risk-item">
        <strong>Stop Loss Coverage:</strong> 
        ${riskMetrics.stopLossMetrics.coverage}% (${riskMetrics.stopLossMetrics.coveredHoldings}/${riskMetrics.stopLossMetrics.totalHoldings})
        ${riskMetrics.stopLossMetrics.isWellProtected ? ' ✅ Good' : ' ⚠️ Low'}
      </div>
      <div class="risk-item">
        <strong>Diversification:</strong> 
        ${riskMetrics.diversification.sectorsCount} sectors, ${riskMetrics.diversification.holdingsCount} holdings
        ${riskMetrics.diversification.isWellDiversified ? ' ✅ Good' : ' ⚠️ Limited'}
      </div>
      <div class="risk-item">
        <strong>Position Sizing:</strong> 
        Max ${riskMetrics.positionSizing.maxPosition}%, Avg ${riskMetrics.positionSizing.avgPosition}%
        ${riskMetrics.positionSizing.isOverConcentrated ? ' ⚠️ Concentrated' : ' ✅ Balanced'}
      </div>
    `;

    // Render sector performance chart
    this.renderSectorPerformanceChart();
  }

  /**
   * Show add holding modal
   */
  showAddHoldingModal(editIndex = null) {
    const modal = document.getElementById('holding-modal');
    const title = document.getElementById('modal-title');
    const form = document.getElementById('holding-form');
    
    if (!modal || !form) return;

    if (editIndex !== null) {
      title.textContent = 'Edit Holding';
      this.populateHoldingForm(this.holdings[editIndex]);
      form.dataset.editIndex = editIndex;
    } else {
      title.textContent = 'Add New Holding';
      form.reset();
      delete form.dataset.editIndex;
    }

    modal.classList.remove('hidden');
  }

  /**
   * Show add to watchlist modal
   */
  showAddWatchlistModal() {
    const modal = document.getElementById('watchlist-modal');
    const form = document.getElementById('watchlist-form');
    
    if (!modal || !form) return;

    form.reset();
    modal.classList.remove('hidden');
  }

  /**
   * Hide modal
   */
  hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('hidden');
    }
  }

  /**
   * Handle holding form submission
   */
  handleHoldingSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const symbol = formData.get('stock-symbol') || document.getElementById('stock-symbol').value;
    const quantity = parseInt(formData.get('quantity'));
    const buyPrice = parseFloat(formData.get('buy-price'));
    const stopLoss = parseFloat(formData.get('stop-loss')) || null;
    const targetPrice = parseFloat(formData.get('target-price')) || null;
    const notes = formData.get('notes') || '';

    // Validation
    if (!symbol || !quantity || !buyPrice) {
      alert('Please fill in all required fields');
      return;
    }

    const company = this.nepseAPI.getCompany(symbol);
    if (!company) {
      alert('Invalid stock symbol');
      return;
    }

    const holding = {
      symbol,
      securityName: company.securityName,
      sector: company.sector,
      quantity,
      buyPrice,
      currentPrice: company.currentPrice || buyPrice,
      change: company.change || 0,
      changePercent: company.changePercent || 0,
      stopLoss,
      targetPrice,
      notes,
      dateAdded: new Date().toISOString()
    };

    const editIndex = e.target.dataset.editIndex;
    if (editIndex !== undefined) {
      // Edit existing holding
      this.holdings[parseInt(editIndex)] = holding;
      console.log(`✏️ Updated holding: ${symbol}`);
    } else {
      // Add new holding
      this.holdings.push(holding);
      console.log(`➕ Added new holding: ${symbol}`);
    }

    this.hideModal('holding-modal');
    this.updateDashboard();
    this.renderHoldings();
  }

  /**
   * Handle watchlist form submission
   */
  handleWatchlistSubmit(e) {
    e.preventDefault();
    
    const symbol = document.getElementById('watchlist-symbol').value;
    
    if (!symbol) {
      alert('Please select a stock symbol');
      return;
    }

    const company = this.nepseAPI.getCompany(symbol);
    if (!company) {
      alert('Invalid stock symbol');
      return;
    }

    // Check if already in watchlist
    if (this.watchlist.some(stock => stock.symbol === symbol)) {
      alert('Stock is already in your watchlist');
      return;
    }

    const watchlistItem = {
      symbol,
      securityName: company.securityName,
      sector: company.sector,
      currentPrice: company.currentPrice || 0,
      change: company.change || 0,
      changePercent: company.changePercent || 0,
      dateAdded: new Date().toISOString()
    };

    this.watchlist.push(watchlistItem);
    console.log(`👁️ Added to watchlist: ${symbol}`);

    this.hideModal('watchlist-modal');
    this.renderWatchlist();
  }

  /**
   * Edit holding
   */
  editHolding(index) {
    this.showAddHoldingModal(index);
  }

  /**
   * Delete holding
   */
  deleteHolding(index) {
    if (confirm('Are you sure you want to delete this holding?')) {
      const holding = this.holdings[index];
      this.holdings.splice(index, 1);
      console.log(`🗑️ Deleted holding: ${holding.symbol}`);
      
      this.updateDashboard();
      this.renderHoldings();
    }
  }

  /**
   * Remove from watchlist
   */
  removeFromWatchlist(index) {
    if (confirm('Remove this stock from your watchlist?')) {
      const stock = this.watchlist[index];
      this.watchlist.splice(index, 1);
      console.log(`🗑️ Removed from watchlist: ${stock.symbol}`);
      
      this.renderWatchlist();
    }
  }

  /**
   * Add to portfolio from watchlist
   */
  addToPortfolioFromWatchlist(index) {
    const stock = this.watchlist[index];
    
    // Pre-populate the add holding modal
    this.showAddHoldingModal();
    
    // Set the stock symbol
    setTimeout(() => {
      document.getElementById('stock-symbol').value = stock.symbol;
      document.getElementById('stock-symbol-input').value = `${stock.symbol} - ${stock.securityName}`;
      document.getElementById('current-price').value = stock.currentPrice;
    }, 100);
  }

  /**
   * Calculate position size
   */
  calculatePosition() {
    const portfolioValue = parseFloat(document.getElementById('portfolio-value').value);
    const riskPercent = parseFloat(document.getElementById('risk-percent').value);
    const entryPrice = parseFloat(document.getElementById('entry-price').value);
    const stopLoss = parseFloat(document.getElementById('stop-loss-calc').value);

    const validation = FinancialCalculations.validateCalculationInputs({
      portfolioValue,
      riskPercent,
      entryPrice,
      stopLoss
    });

    if (!validation.isValid) {
      document.getElementById('position-result').innerHTML = `
        <div class="error">
          <strong>Validation Errors:</strong><br>
          ${DataFormatters.formatValidationErrors(validation.errors)}
        </div>
      `;
      return;
    }

    const result = FinancialCalculations.calculatePositionSize(
      portfolioValue,
      riskPercent,
      entryPrice,
      stopLoss
    );

    if (!result) {
      document.getElementById('position-result').innerHTML = '<div class="error">Unable to calculate position size</div>';
      return;
    }

    document.getElementById('position-result').innerHTML = `
      <div class="calculation-success">
        <h4>Position Size Calculation</h4>
        <div><strong>Recommended Shares:</strong> ${result.shares.toLocaleString()}</div>
        <div><strong>Total Cost:</strong> ${DataFormatters.formatCurrency(result.totalCost)}</div>
        <div><strong>Maximum Loss:</strong> ${DataFormatters.formatCurrency(result.maxLoss)}</div>
        <div><strong>Risk per Share:</strong> ${DataFormatters.formatCurrency(result.riskPerShare)}</div>
      </div>
    `;
  }

  /**
   * Calculate risk reward
   */
  calculateRiskReward() {
    const entryPrice = parseFloat(document.getElementById('rr-entry').value);
    const stopLoss = parseFloat(document.getElementById('rr-stop').value);
    const targetPrice = parseFloat(document.getElementById('rr-target').value);

    const validation = FinancialCalculations.validateCalculationInputs({
      entryPrice,
      stopLoss,
      targetPrice
    });

    if (!validation.isValid) {
      document.getElementById('rr-result').innerHTML = `
        <div class="error">
          <strong>Validation Errors:</strong><br>
          ${DataFormatters.formatValidationErrors(validation.errors)}
        </div>
      `;
      return;
    }

    const result = FinancialCalculations.calculateRiskReward(entryPrice, stopLoss, targetPrice);

    if (!result) {
      document.getElementById('rr-result').innerHTML = '<div class="error">Unable to calculate risk/reward ratio</div>';
      return;
    }

    const ratioClass = result.isGoodRatio ? 'success' : 'warning';

    document.getElementById('rr-result').innerHTML = `
      <div class="calculation-${ratioClass}">
        <h4>Risk/Reward Analysis</h4>
        <div><strong>Risk/Reward Ratio:</strong> 1:${result.ratio} ${result.isGoodRatio ? '✅' : '⚠️'}</div>
        <div><strong>Risk Amount:</strong> ${DataFormatters.formatCurrency(result.risk)} (${DataFormatters.formatPercentage(result.lossPercent)})</div>
        <div><strong>Reward Potential:</strong> ${DataFormatters.formatCurrency(result.reward)} (${DataFormatters.formatPercentage(result.gainPercent)})</div>
        <div><strong>Recommendation:</strong> ${result.isGoodRatio ? 'Good trade setup' : 'Consider better risk/reward'}</div>
      </div>
    `;
  }

  /**
   * Utility method to update element content
   */
  updateElement(id, content) {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = content;
    }
  }

  /**
   * Populate holding form for editing
   */
  populateHoldingForm(holding) {
    document.getElementById('stock-symbol').value = holding.symbol;
    document.getElementById('stock-symbol-input').value = `${holding.symbol} - ${holding.securityName}`;
    document.getElementById('quantity').value = holding.quantity;
    document.getElementById('buy-price').value = holding.buyPrice;
    document.getElementById('current-price').value = holding.currentPrice;
    document.getElementById('stop-loss').value = holding.stopLoss || '';
    document.getElementById('target-price').value = holding.targetPrice || '';
    document.getElementById('notes').value = holding.notes || '';
  }

  /**
   * Get portfolio data for export
   */
  getPortfolioData() {
    return {
      holdings: this.holdings,
      watchlist: this.watchlist,
      metrics: FinancialCalculations.calculatePortfolioMetrics(this.holdings),
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Load portfolio data from import
   */
  loadPortfolioData(data) {
    if (data.holdings) this.holdings = data.holdings;
    if (data.watchlist) this.watchlist = data.watchlist;
    
    this.updateDashboard();
    this.renderHoldings();
    this.renderWatchlist();
    this.renderAnalytics();
    
    console.log('📊 Portfolio data loaded successfully');
  }

  // Chart rendering methods will be implemented in the next update
  renderSectorChart() {
    // TODO: Implement sector allocation chart
    console.log('📊 Rendering sector chart...');
  }

  renderPerformanceChart() {
    // TODO: Implement performance overview chart
    console.log('📊 Rendering performance chart...');
  }

  renderSectorPerformanceChart() {
    // TODO: Implement sector performance chart
    console.log('📊 Rendering sector performance chart...');
  }
}