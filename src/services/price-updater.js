/**
 * Price Updater Service
 * Handles real-time price updates from various NEPSE APIs
 */
export class PriceUpdater {
  constructor(nepseAPI) {
    this.nepseAPI = nepseAPI;
    this.updateFrequency = 15000; // 15 seconds
    this.priceUpdateInterval = null;
    this.lastPriceUpdate = null;
    this.isUpdatingPrices = false;
    this.countdownTimer = null;
    this.countdownSeconds = 0;
  }

  /**
   * Fetch real prices from NEPSE APIs
   */
  async fetchRealPricesFromAPI() {
    if (this.isUpdatingPrices) return;
    
    this.isUpdatingPrices = true;
    console.log('🔄 Fetching real prices from NEPSE API...');
    this.updatePriceIndicator('updating');
    
    try {
      // Try multiple API endpoints for live market data - updated with working 2025 endpoints
      const priceEndpoints = [
        // Working NEPSE API endpoints found in January 2025
        'https://api.allorigins.win/get?url=' + encodeURIComponent('https://nepalstock-api.herokuapp.com/api/security'),
        'https://api.allorigins.win/get?url=' + encodeURIComponent('https://nepalstock-api.herokuapp.com/todaysprice'),
        
        // Alternative CORS-friendly endpoints
        'https://corsproxy.io/?' + encodeURIComponent('https://nepalstock-api.herokuapp.com/api/security'),
        'https://corsproxy.io/?' + encodeURIComponent('https://nepalstock-api.herokuapp.com/todaysprice'),
        
        // Legacy endpoints (may be down but worth trying)
        'https://api.allorigins.win/get?url=' + encodeURIComponent('http://nepstockapi.herokuapp.com/'),
        'https://api.allorigins.win/get?url=' + encodeURIComponent('http://apinepse.herokuapp.com/'),
        
        // Last resort - generate realistic mock data
        'mock-data-fallback'
      ];
      
      let priceData = null;
      let lastError = null;
      
      for (let i = 0; i < priceEndpoints.length; i++) {
        try {
          console.log(`Trying price API ${i + 1}/${priceEndpoints.length}...`);
          
          // Special handling for mock data fallback
          if (priceEndpoints[i] === 'mock-data-fallback') {
            console.log('🔄 All APIs failed, using mock data fallback...');
            throw new Error('Using mock data fallback - all real APIs unavailable');
          }
          
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 15000);
          
          const response = await fetch(priceEndpoints[i], {
            signal: controller.signal,
            headers: {
              'Accept': 'application/json',
              'Content-Type': 'application/json'
            }
          });
          
          clearTimeout(timeoutId);
          
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }
          
          let data = await response.json();
          
          // Log API response for debugging
          if (i === 0) { // Only log for first API to avoid spam
            console.log(`📊 API ${i + 1} raw response type:`, typeof data, Array.isArray(data) ? `Array[${data.length}]` : 'Object');
          }
          
          // Handle CORS proxy responses
          if (data.contents) {
            data = JSON.parse(data.contents);
          }
          
          // Handle different API response formats
          if (data) {
            if (Array.isArray(data)) {
              priceData = data;
            } else if (data.data && Array.isArray(data.data)) {
              priceData = data.data;
            } else if (data.securities && Array.isArray(data.securities)) {
              priceData = data.securities;
            } else if (typeof data === 'object') {
              // Handle single object responses or nested structures
              priceData = [data];
            }
            
            if (priceData && priceData.length > 0) {
              // Quick data quality check - validate multiple samples
              const samples = priceData.slice(0, 5); // Check first 5 stocks
              let validPriceCount = 0;
              let hasSymbolCount = 0;
              
              samples.forEach(sample => {
                const hasPrice = parseFloat(sample.ltp || sample.lastTradedPrice || sample.currentPrice || sample.closingPrice || 0);
                const hasSymbol = sample.symbol || sample.stockSymbol;
                
                if (hasSymbol) hasSymbolCount++;
                if (hasPrice > 0) validPriceCount++;
              });
              
              const priceQuality = (validPriceCount / samples.length) * 100;
              const symbolQuality = (hasSymbolCount / samples.length) * 100;
              
              console.log(`✅ Got data from API ${i + 1}: ${priceData.length} stocks`);
              console.log(`📊 Quality: Symbols=${symbolQuality.toFixed(0)}%, Prices=${priceQuality.toFixed(0)}%`);
              
              // Only accept APIs with real price data (at least 80% should have prices)
              if (priceQuality >= 80 && symbolQuality >= 90) {
                console.log(`🎯 High quality data found! Using API ${i + 1}`);
                
                // Log sample for verification
                const goodSample = samples.find(s => {
                  const price = parseFloat(s.ltp || s.lastTradedPrice || s.currentPrice || s.closingPrice || 0);
                  return price > 0 && (s.symbol || s.stockSymbol);
                });
                
                if (goodSample) {
                  const symbol = goodSample.symbol || goodSample.stockSymbol;
                  const price = parseFloat(goodSample.ltp || goodSample.lastTradedPrice || goodSample.currentPrice || goodSample.closingPrice || 0);
                  console.log(`🏦 Sample: ${symbol} = NPR ${price}`);
                }
                
                break;
              } else {
                console.warn(`⚠️ API ${i + 1} has poor data quality (${priceQuality.toFixed(0)}% prices). Trying next API...`);
                priceData = null; // Reject this API and try the next one
              }
            }
          }
          
        } catch (error) {
          lastError = error;
          console.warn(`Price API ${i + 1} failed:`, error.message);
        }
      }
      
      if (!priceData || priceData.length === 0) {
        throw new Error(`No APIs provided quality price data. Last error: ${lastError?.message}`);
      }
      
      // Update prices in database
      const updateResult = this.updatePricesInDatabase(priceData);
      
      this.lastPriceUpdate = new Date();
      console.log(`✅ Updated prices for ${updateResult.updatedCount} stocks at ${this.lastPriceUpdate.toLocaleTimeString()}`);
      
      this.updatePriceIndicator('success');
      return updateResult;
      
    } catch (error) {
      console.error('❌ All NEPSE APIs are currently unavailable:', error.message);
      console.log('🌐 This could be due to:');
      console.log('  • API servers are down');
      console.log('  • Network connectivity issues'); 
      console.log('  • CORS restrictions from local server');
      console.log('  • API endpoints have changed');
      
      // Show user-friendly error message
      this.showPriceUpdateError('All NEPSE APIs unavailable - using demo data');
      
      // Try fallback strategy
      console.log('📊 Switching to demo mode with realistic mock data...');
      console.warn('⚠️ DEMO MODE: Using simulated data - not for real trading!');
      
      // Generate mock data
      const mockResult = this.generateMockPriceData();
      this.updatePriceIndicator('error');
      
      // Suggest solutions to user
      console.log('💡 Troubleshooting suggestions:');
      console.log('  • Check your internet connection');
      console.log('  • Use HTTPS live server instead of HTTP');
      console.log('  • Try a different browser');
      
      return mockResult;
      
    } finally {
      this.isUpdatingPrices = false;
    }
  }

  /**
   * Update prices in the stock database
   */
  updatePricesInDatabase(priceData) {
    let updatedCount = 0;
    let processedCount = 0;
    
    priceData.forEach(stock => {
      processedCount++;
      
      // Handle different symbol field names from various APIs
      const symbol = stock.symbol || stock.stockSymbol || stock.securityName || stock.companyCode;
      
      if (symbol && this.nepseAPI.stockDatabase[symbol]) {
        const oldPrice = this.nepseAPI.stockDatabase[symbol].currentPrice || 0;
        
        // Handle different price field names from various APIs - prioritize real trading data
        const newPrice = parseFloat(
          stock.ltp || 
          stock.lastTradedPrice || 
          stock.currentPrice || 
          stock.closingPrice || 
          stock.previousDayClosePrice || 
          stock.price || 0
        );
        
        // Handle different change field names
        const change = parseFloat(
          stock.change || 
          stock.pointChange || 
          stock.netChange || 
          stock.differenceRs || 0
        );
        
        // Handle different percentage change field names
        let changePercent = parseFloat(
          stock.percentChange || 
          stock.percentageChange || 
          stock.changePercent || 
          stock.differencePercent || 0
        );
        
        // Calculate percentage if not provided but we have change and price
        if (changePercent === 0 && change !== 0 && newPrice > 0) {
          const previousPrice = newPrice - change;
          changePercent = previousPrice > 0 ? (change / previousPrice) * 100 : 0;
        }
        
        if (newPrice > 0) {
          // Use real data
          this.nepseAPI.stockDatabase[symbol].currentPrice = newPrice;
          this.nepseAPI.stockDatabase[symbol].change = change;
          this.nepseAPI.stockDatabase[symbol].changePercent = changePercent;
          this.nepseAPI.stockDatabase[symbol].volume = stock.volume || stock.totalTradeQuantity || 0;
          this.nepseAPI.stockDatabase[symbol].turnover = stock.turnover || stock.totalTradedValue || 0;
          updatedCount++;
          
          if (Math.abs(oldPrice - newPrice) > 0.01 && processedCount <= 5) { // Only log first few real updates
            console.log(`📈 ${symbol}: ${oldPrice.toFixed(2)} → ${newPrice.toFixed(2)} (${changePercent > 0 ? '+' : ''}${changePercent.toFixed(2)}%)`);
          }
        }
      } else if (processedCount <= 3) {
        // Log missing symbols for first few items
        console.log(`⚠️ Symbol not found in database: ${symbol}`);
      }
    });
    
    console.log(`📊 Processed ${processedCount} items, updated ${updatedCount} stocks`);
    
    return {
      processedCount,
      updatedCount,
      timestamp: new Date()
    };
  }

  /**
   * Generate realistic mock price data
   */
  generateMockPriceData() {
    console.log('📊 Loading realistic mock price data for demo...');
    console.warn('⚠️  IMPORTANT: This is SIMULATED data for demo purposes only!');
    
    // Add visual indicator for mock data
    this.showMockDataWarning();
    
    let updatedCount = 0;
    
    Object.keys(this.nepseAPI.stockDatabase).forEach(symbol => {
      if (this.nepseAPI.stockDatabase[symbol]) {
        // Generate realistic mock prices based on sector if no real price exists
        if (!this.nepseAPI.stockDatabase[symbol].currentPrice || this.nepseAPI.stockDatabase[symbol].currentPrice === 0) {
          const sector = this.nepseAPI.stockDatabase[symbol].sector;
          let basePrice = 500; // Default base price
          
          // Set realistic price ranges by sector
          if (sector === 'Banking') {
            basePrice = Math.random() * 800 + 400; // 400-1200
          } else if (sector === 'Hydropower') {
            basePrice = Math.random() * 600 + 300; // 300-900
          } else if (sector === 'Insurance') {
            basePrice = Math.random() * 400 + 500; // 500-900
          } else if (sector === 'Manufacturing' && symbol === 'UNL') {
            basePrice = Math.random() * 5000 + 15000; // 15000-20000 for UNL
          } else {
            basePrice = Math.random() * 500 + 200; // 200-700
          }
          
          const change = (Math.random() - 0.5) * 40; // -20 to +20
          const changePercent = basePrice > 0 ? (change / basePrice) * 100 : 0;
          
          this.nepseAPI.stockDatabase[symbol].currentPrice = Math.round(basePrice * 100) / 100;
          this.nepseAPI.stockDatabase[symbol].change = Math.round(change * 100) / 100;
          this.nepseAPI.stockDatabase[symbol].changePercent = Math.round(changePercent * 100) / 100;
          updatedCount++;
        }
      }
    });
    
    console.log('📊 Mock price data loaded for', Object.keys(this.nepseAPI.stockDatabase).length, 'stocks');
    
    return {
      processedCount: Object.keys(this.nepseAPI.stockDatabase).length,
      updatedCount,
      timestamp: new Date(),
      isMockData: true
    };
  }

  /**
   * Show mock data warning in UI
   */
  showMockDataWarning() {
    // Update the last update time to show mock data warning
    const statusElement = document.getElementById('last-update-time');
    if (statusElement) {
      statusElement.textContent = 'Demo Data';
      statusElement.style.color = 'var(--color-warning)';
      statusElement.style.fontWeight = 'bold';
    }
    
    // Add warning to price update indicator
    const indicator = document.getElementById('price-update-indicator');
    if (indicator) {
      indicator.className = 'update-indicator error';
    }
    
    // Log warning every 30 seconds to remind users
    setTimeout(() => {
      console.warn('🚨 REMINDER: Currently using MOCK DATA - not real market prices!');
    }, 30000);
  }

  /**
   * Show price update error message
   */
  showPriceUpdateError(errorMessage) {
    // Display user-friendly error notification
    const statusElement = document.getElementById('last-update-time');
    if (statusElement) {
      statusElement.textContent = 'Update Failed';
      statusElement.style.color = 'var(--color-error)';
    }
    
    // Optional: Show temporary toast notification
    console.warn('📡 Price Update Issue:', errorMessage);
    
    // Reset error styling after 5 seconds
    setTimeout(() => {
      if (statusElement) {
        statusElement.style.color = '';
      }
    }, 5000);
  }

  /**
   * Update price indicator in UI
   */
  updatePriceIndicator(status) {
    const indicator = document.getElementById('price-update-indicator');
    const timeElement = document.getElementById('last-update-time');
    
    if (!indicator) return;
    
    indicator.className = `update-indicator ${status}`;
    
    if (timeElement && status === 'success' && this.lastPriceUpdate) {
      timeElement.textContent = this.lastPriceUpdate.toLocaleTimeString();
      timeElement.style.color = '';
      timeElement.style.fontWeight = '';
    }
  }

  /**
   * Start periodic price updates
   */
  startPriceUpdates() {
    console.log('🚀 Starting periodic price updates...');
    
    // Start the countdown timer
    this.startCountdownTimer();
    
    // Set up periodic updates
    this.priceUpdateInterval = setInterval(() => {
      // Only update if page is visible (save resources)
      if (document.visibilityState === 'visible') {
        console.log('⏰ Periodic price update triggered');
        this.resetCountdownTimer();
        this.fetchRealPricesFromAPI();
      } else {
        console.log('⏸️ Page hidden, skipping price update');
      }
    }, this.updateFrequency);
    
    // Handle visibility changes
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        console.log('👁️ Page visible - resuming price updates');
        // Immediately update when page becomes visible
        if (this.lastPriceUpdate) {
          const timeSinceUpdate = Date.now() - this.lastPriceUpdate.getTime();
          if (timeSinceUpdate > this.updateFrequency) {
            console.log('⚡ Updating prices after page became visible');
            this.fetchRealPricesFromAPI();
          }
        }
      } else {
        console.log('😴 Page hidden - pausing price updates');
      }
    });
    
    console.log(`✅ Price updates started - will update every ${this.updateFrequency / 1000} seconds`);
  }

  /**
   * Stop price updates
   */
  stopPriceUpdates() {
    if (this.priceUpdateInterval) {
      clearInterval(this.priceUpdateInterval);
      this.priceUpdateInterval = null;
      console.log('🛑 Periodic price updates stopped');
    }
    
    this.stopCountdownTimer();
  }

  /**
   * Start countdown timer
   */
  startCountdownTimer() {
    this.countdownSeconds = Math.floor(this.updateFrequency / 1000);
    this.updateCountdownDisplay();
    
    this.countdownTimer = setInterval(() => {
      this.countdownSeconds--;
      this.updateCountdownDisplay();
      
      if (this.countdownSeconds <= 0) {
        this.countdownSeconds = Math.floor(this.updateFrequency / 1000);
      }
    }, 1000);
  }

  /**
   * Stop countdown timer
   */
  stopCountdownTimer() {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  }

  /**
   * Reset countdown timer
   */
  resetCountdownTimer() {
    this.countdownSeconds = Math.floor(this.updateFrequency / 1000);
    this.updateCountdownDisplay();
  }

  /**
   * Update countdown display
   */
  updateCountdownDisplay() {
    const timerElement = document.getElementById('countdown-timer');
    if (timerElement) {
      const minutes = Math.floor(this.countdownSeconds / 60);
      const seconds = this.countdownSeconds % 60;
      timerElement.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
  }

  /**
   * Manual price update
   */
  manualPriceUpdate() {
    console.log('🔄 Manual price update requested');
    this.resetCountdownTimer();
    return this.fetchRealPricesFromAPI();
  }

  /**
   * Get price update status
   */
  getPriceUpdateStatus() {
    return {
      isActive: !!this.priceUpdateInterval,
      isUpdating: this.isUpdatingPrices,
      frequency: this.updateFrequency,
      lastUpdate: this.lastPriceUpdate ? this.lastPriceUpdate.toLocaleString() : null,
      nextUpdate: this.lastPriceUpdate ? 
        new Date(this.lastPriceUpdate.getTime() + this.updateFrequency).toLocaleString() : null
    };
  }
}