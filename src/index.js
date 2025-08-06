/**
 * NEPSE Portfolio Manager - Main Entry Point
 * Modern Webpack-based Architecture
 * 
 * This is the main entry point that initializes and coordinates all application components
 */

// Import CSS for webpack processing
import './styles/main.scss';

// Import core services
import { NepseAPI } from './services/nepse-api.js';
import { PriceUpdater } from './services/price-updater.js';
import { MarketStatus } from './services/market-status.js';

// Import main portfolio component
import { Portfolio } from './components/Portfolio.js';

// Import specialized components
import { Holdings } from './components/Holdings.js';
import { Watchlist } from './components/Watchlist.js';
import { Calculator } from './components/Calculator.js';
import { Analytics } from './components/Analytics.js';

// Import utilities
import { FinancialCalculations } from './utils/calculations.js';
import { DataFormatters } from './utils/formatters.js';

/**
 * NEPSEPortfolioApp - Main Application Class
 * Orchestrates all services and components
 */
class NEPSEPortfolioApp {
  constructor() {
    console.log('🚀 Initializing NEPSE Portfolio Manager v2.0 (Webpack)');
    
    // Initialize core services
    this.nepseAPI = new NepseAPI();
    this.priceUpdater = new PriceUpdater(this.nepseAPI);
    this.marketStatus = new MarketStatus();
    
    // Initialize main portfolio component
    this.portfolio = new Portfolio(this.nepseAPI, this.priceUpdater);
    
    // Initialize specialized components
    this.holdings = new Holdings(this.portfolio);
    this.watchlist = new Watchlist(this.portfolio);
    this.calculator = new Calculator();
    this.analytics = new Analytics(this.portfolio);
    
    // Application state
    this.isInitialized = false;
    this.isLoading = true;
    
    // Make portfolio globally accessible for backward compatibility
    window.portfolio = this.portfolio;
    window.app = this;
    
    // Debug utilities
    this.setupDebugTools();
  }
  
  /**
   * Initialize the application
   */
  async init() {
    try {
      console.log('📊 Starting NEPSE Portfolio Manager initialization...');
      
      this.showLoadingState();
      
      // Initialize NEPSE API and load company data
      await this.nepseAPI.init();
      console.log('✅ NEPSE API initialized');
      
      // Initialize market status monitoring
      this.marketStatus.startMarketStatusMonitoring();
      console.log('✅ Market status monitoring started');
      
      // Load sample data
      this.loadSampleData();
      console.log('✅ Sample data loaded');
      
      // Start price updates
      this.priceUpdater.startPriceUpdates();
      console.log('✅ Price updates started');
      
      // Initialize UI components
      this.initializeUI();
      console.log('✅ UI components initialized');
      
      // Set up event listeners
      this.setupEventListeners();
      console.log('✅ Event listeners set up');
      
      this.hideLoadingState();
      this.isInitialized = true;
      this.isLoading = false;
      
      console.log('🎉 NEPSE Portfolio Manager fully initialized!');
      console.log('📈 Ready to manage your NEPSE investments');
      
      // Show startup success message
      this.showStartupMessage();
      
    } catch (error) {
      console.error('❌ Failed to initialize NEPSE Portfolio Manager:', error);
      this.showInitializationError(error);
    }
  }
  
  /**
   * Initialize UI components
   */
  initializeUI() {
    // Update stock dropdowns with loaded companies
    this.nepseAPI.updateStockDropdowns();
    
    // Initial render of all components
    this.portfolio.updateDashboard();
    this.holdings.render();
    this.watchlist.render();
    this.analytics.render();
    
    // Set default active tab
    this.portfolio.switchTab('overview');
  }
  
  /**
   * Set up global event listeners
   */
  setupEventListeners() {
    // Handle window events
    window.addEventListener('beforeunload', () => {
      this.cleanup();
    });
    
    // Handle visibility changes for performance optimization
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        console.log('👁️ App visible - resuming operations');
      } else {
        console.log('😴 App hidden - optimizing performance');
      }
    });
    
    // Handle network status changes
    window.addEventListener('online', () => {
      console.log('🌐 Network connected - resuming API calls');
      if (this.isInitialized) {
        this.priceUpdater.manualPriceUpdate();
      }
    });
    
    window.addEventListener('offline', () => {
      console.log('📴 Network disconnected - entering offline mode');
    });
  }
  
  /**
   * Load sample data for demonstration
   */
  loadSampleData() {
    console.log('📊 Loading sample portfolio data...');
    
    // Sample holdings data
    const sampleHoldings = [
      {
        symbol: 'NABIL',
        securityName: 'Nabil Bank Limited',
        sector: 'Banking',
        quantity: 100,
        buyPrice: 1200,
        currentPrice: 1250,
        change: 10,
        changePercent: 0.8,
        stopLoss: 1150,
        targetPrice: 1350,
        notes: 'Strong fundamentals, good dividend yield',
        dateAdded: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days ago
      },
      {
        symbol: 'UPPER',
        securityName: 'Upper Tamakoshi Hydropower',
        sector: 'Hydropower',
        quantity: 200,
        buyPrice: 450,
        currentPrice: 485,
        change: 15,
        changePercent: 3.2,
        stopLoss: 420,
        targetPrice: 550,
        notes: 'Renewable energy growth potential',
        dateAdded: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString() // 15 days ago
      },
      {
        symbol: 'NLIC',
        securityName: 'Nepal Life Insurance Company',
        sector: 'Insurance',
        quantity: 150,
        buyPrice: 800,
        currentPrice: 785,
        change: -8,
        changePercent: -1.0,
        stopLoss: 750,
        targetPrice: 900,
        notes: 'Insurance sector recovery play',
        dateAdded: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days ago
      }
    ];
    
    // Sample watchlist data
    const sampleWatchlist = [
      {
        symbol: 'EBL',
        securityName: 'Everest Bank Limited',
        sector: 'Banking',
        currentPrice: 680,
        change: 5,
        changePercent: 0.7,
        dateAdded: new Date().toISOString()
      },
      {
        symbol: 'CHCL',
        securityName: 'Chilime Hydropower Company',
        sector: 'Hydropower',
        currentPrice: 520,
        change: -12,
        changePercent: -2.3,
        dateAdded: new Date().toISOString()
      }
    ];
    
    // Load sample data into portfolio
    this.portfolio.holdings = sampleHoldings;
    this.portfolio.watchlist = sampleWatchlist;
    
    console.log(`✅ Loaded ${sampleHoldings.length} sample holdings and ${sampleWatchlist.length} watchlist items`);
  }
  
  /**
   * Show loading state
   */
  showLoadingState() {
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.classList.remove('hidden');
    }
    
    // Update various loading indicators
    const indicators = [
      'companies-loading',
      'price-loading', 
      'market-loading'
    ];
    
    indicators.forEach(id => {
      const element = document.getElementById(id);
      if (element) {
        element.classList.remove('hidden');
      }
    });
  }
  
  /**
   * Hide loading state
   */
  hideLoadingState() {
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.classList.add('hidden');
    }
    
    // Hide loading indicators
    const indicators = [
      'companies-loading',
      'price-loading',
      'market-loading'
    ];
    
    indicators.forEach(id => {
      const element = document.getElementById(id);
      if (element) {
        element.classList.add('hidden');
      }
    });
  }
  
  /**
   * Show startup success message
   */
  showStartupMessage() {
    console.log('🎯 NEPSE Portfolio Manager Features:');
    console.log('  📊 Live market data from NEPSE APIs');
    console.log('  💼 Complete portfolio management');
    console.log('  👁️ Stock watchlist monitoring');  
    console.log('  🧮 Position size calculator');
    console.log('  📈 Risk/reward calculator');
    console.log('  📊 Advanced analytics & charts');
    console.log('  📱 Mobile-responsive design');
    console.log('  🌙 Dark/light mode support');
    
    // Show version info
    console.log(`\n🔧 Technical Details:`);
    console.log(`  • Architecture: Modern ES6 Modules + Webpack`);
    console.log(`  • Components: ${Object.keys(this).filter(k => k.endsWith('API') || k.endsWith('updater') || k.endsWith('Status')).length} services, 5 UI components`);
    console.log(`  • Companies: ${Object.keys(this.nepseAPI.stockDatabase).length} NEPSE securities`);
    console.log(`  • Update Frequency: Every 15 seconds`);
    
    // Show sample data info
    if (this.portfolio.holdings.length > 0) {
      console.log(`\n📈 Sample Portfolio Loaded:`);
      console.log(`  • Holdings: ${this.portfolio.holdings.length} stocks`);
      console.log(`  • Watchlist: ${this.portfolio.watchlist.length} stocks`);
      console.log(`  • Ready for demo or replace with your data`);
    }
  }
  
  /**
   * Show initialization error
   */
  showInitializationError(error) {
    const errorContainer = document.getElementById('initialization-error');
    if (errorContainer) {
      errorContainer.innerHTML = `
        <div class="error-message">
          <h3>❌ Initialization Error</h3>
          <p>Failed to initialize NEPSE Portfolio Manager:</p>
          <code>${error.message}</code>
          <button class="btn btn--primary" onclick="location.reload()">Retry</button>
        </div>
      `;
      errorContainer.classList.remove('hidden');
    }
    
    this.hideLoadingState();
  }
  
  /**
   * Set up debug tools for development
   */
  setupDebugTools() {
    // Global debug object
    window.debugNEPSE = {
      app: this,
      
      // Quick access to components
      portfolio: () => this.portfolio,
      nepseAPI: () => this.nepseAPI,
      priceUpdater: () => this.priceUpdater,
      
      // Company data access
      getCompanies: () => this.nepseAPI.stockDatabase,
      getCompanyCount: () => Object.keys(this.nepseAPI.stockDatabase).length,
      searchCompanies: (query) => this.nepseAPI.searchCompanies(query),
      
      // Portfolio data access
      getHoldings: () => this.portfolio.holdings,
      getWatchlist: () => this.portfolio.watchlist,
      getMetrics: () => FinancialCalculations.calculatePortfolioMetrics(this.portfolio.holdings),
      
      // Manual triggers
      updatePrices: () => this.priceUpdater.manualPriceUpdate(),
      updateMarketStatus: () => this.marketStatus.updateMarketStatus(),
      refreshUI: () => {
        this.holdings.render();
        this.watchlist.render();
        this.analytics.render();
        this.portfolio.updateDashboard();
      },
      
      // Export functionality
      exportData: () => {
        return {
          holdings: this.portfolio.holdings,
          watchlist: this.portfolio.watchlist,
          companies: Object.keys(this.nepseAPI.stockDatabase).length,
          timestamp: new Date().toISOString()
        };
      }
    };
    
    // Log debug info
    console.log('🔧 Debug tools available at window.debugNEPSE');
    console.log('   Examples: debugNEPSE.getCompanyCount(), debugNEPSE.updatePrices()');
  }
  
  /**
   * Cleanup on app shutdown
   */
  cleanup() {
    console.log('🧹 Cleaning up NEPSE Portfolio Manager...');
    
    if (this.priceUpdater) {
      this.priceUpdater.stopPriceUpdates();
    }
    
    if (this.marketStatus) {
      this.marketStatus.stopMarketStatusMonitoring();
    }
  }
  
  /**
   * Get application status
   */
  getStatus() {
    return {
      initialized: this.isInitialized,
      loading: this.isLoading,
      companiesLoaded: Object.keys(this.nepseAPI?.stockDatabase || {}).length,
      holdingsCount: this.portfolio?.holdings?.length || 0,
      watchlistCount: this.portfolio?.watchlist?.length || 0,
      priceUpdatesActive: this.priceUpdater?.getPriceUpdateStatus()?.isActive || false,
      marketStatusActive: this.marketStatus?.marketStatusInterval !== null,
      lastInitialized: new Date().toISOString()
    };
  }
}

/**
 * Initialize application when DOM is loaded
 */
document.addEventListener('DOMContentLoaded', async () => {
  console.log('🌟 DOM loaded - starting NEPSE Portfolio Manager...');
  
  try {
    // Create and initialize the main application
    const app = new NEPSEPortfolioApp();
    await app.init();
    
    // Make app globally accessible
    window.nepseApp = app;
    
  } catch (error) {
    console.error('💥 Critical error during app initialization:', error);
    
    // Show user-friendly error message
    const appContainer = document.getElementById('app');
    if (appContainer) {
      appContainer.innerHTML = `
        <div class="critical-error">
          <h1>❌ Application Error</h1>
          <p>NEPSE Portfolio Manager failed to initialize.</p>
          <details>
            <summary>Technical Details</summary>
            <pre>${error.message}\n${error.stack}</pre>
          </details>
          <button onclick="location.reload()" class="btn btn--primary">Reload Application</button>
        </div>
      `;
    }
  }
});

// Export for potential external usage
export { NEPSEPortfolioApp };