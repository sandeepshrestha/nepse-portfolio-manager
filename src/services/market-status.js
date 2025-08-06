/**
 * Market Status Service
 * Handles NEPSE market status, trading hours, and time zone calculations
 */
export class MarketStatus {
  constructor() {
    this.marketStatusInterval = null;
  }

  /**
   * Get current market status based on Nepal time and trading hours
   */
  getMarketStatus() {
    const now = new Date();
    
    // Convert to Nepal Time (UTC+5:45)
    const nepaliTime = new Date(now.getTime() + (5.75 * 60 * 60 * 1000));
    const day = nepaliTime.getDay(); // 0=Sunday, 1=Monday, ..., 6=Saturday
    const time = nepaliTime.getHours() * 100 + nepaliTime.getMinutes(); // HHMM format
    
    // NEPSE trading hours: Sunday to Thursday, 11:00 AM to 3:00 PM
    const isWeekday = day >= 0 && day <= 4; // Sunday (0) to Thursday (4)
    const isMarketHours = time >= 1100 && time <= 1500; // 11:00 AM to 3:00 PM
    const isPreMarket = time >= 1000 && time < 1100; // 10:00 AM to 11:00 AM
    const isAfterHours = time > 1500 && time <= 1700; // 3:00 PM to 5:00 PM
    
    let status, text, className;
    
    if (!isWeekday) {
      status = 'weekend';
      text = 'Market Closed (Weekend)';
      className = 'weekend';
    } else if (isMarketHours) {
      status = 'open';
      text = 'Market Open';
      className = 'market-open';
    } else if (isPreMarket) {
      status = 'pre-market';
      text = 'Pre-Market';
      className = 'pre-market';
    } else if (isAfterHours) {
      status = 'after-hours';
      text = 'After Hours';
      className = 'after-hours';
    } else {
      status = 'closed';
      text = 'Market Closed';
      className = 'market-closed';
    }
    
    return {
      status,
      text,
      className,
      nepaliTime: nepaliTime.toLocaleString('en-US', {
        timeZone: 'Asia/Kathmandu',
        weekday: 'long',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }),
      isTrading: isWeekday && isMarketHours,
      nextTradingDay: this.getNextTradingDay(nepaliTime),
      timeUntilOpen: this.getTimeUntilOpen(nepaliTime),
      timeUntilClose: this.getTimeUntilClose(nepaliTime)
    };
  }

  /**
   * Get next trading day
   */
  getNextTradingDay(nepaliTime) {
    const nextDay = new Date(nepaliTime);
    let daysToAdd = 1;
    
    // If it's Friday (5), next trading day is Sunday (add 2 days)
    // If it's Saturday (6), next trading day is Sunday (add 1 day)
    if (nepaliTime.getDay() === 5) { // Friday
      daysToAdd = 2;
    } else if (nepaliTime.getDay() === 6) { // Saturday
      daysToAdd = 1;
    }
    
    nextDay.setDate(nextDay.getDate() + daysToAdd);
    return nextDay.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric'
    });
  }

  /**
   * Get time until market opens
   */
  getTimeUntilOpen(nepaliTime) {
    const day = nepaliTime.getDay();
    const time = nepaliTime.getHours() * 100 + nepaliTime.getMinutes();
    
    // If it's a trading day and before market open
    if (day >= 0 && day <= 4 && time < 1100) {
      const marketOpen = new Date(nepaliTime);
      marketOpen.setHours(11, 0, 0, 0);
      
      const diff = marketOpen.getTime() - nepaliTime.getTime();
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      
      return `${hours}h ${minutes}m`;
    }
    
    return null;
  }

  /**
   * Get time until market closes
   */
  getTimeUntilClose(nepaliTime) {
    const day = nepaliTime.getDay();
    const time = nepaliTime.getHours() * 100 + nepaliTime.getMinutes();
    
    // If it's a trading day and during market hours
    if (day >= 0 && day <= 4 && time >= 1100 && time < 1500) {
      const marketClose = new Date(nepaliTime);
      marketClose.setHours(15, 0, 0, 0);
      
      const diff = marketClose.getTime() - nepaliTime.getTime();
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      
      return `${hours}h ${minutes}m`;
    }
    
    return null;
  }

  /**
   * Update market status in the UI
   */
  updateMarketStatus() {
    const status = this.getMarketStatus();
    
    // Update status indicator
    const statusIndicator = document.getElementById('market-status-indicator');
    const statusText = document.getElementById('market-status-text');
    
    if (statusIndicator) {
      statusIndicator.className = `status-indicator ${status.className}`;
    }
    
    if (statusText) {
      statusText.textContent = status.text;
    }
    
    // Log status change
    console.log(`📊 Market Status: ${status.text} (${status.nepaliTime})`);
    
    return status;
  }

  /**
   * Start market status monitoring
   */
  startMarketStatusMonitoring() {
    // Update immediately
    this.updateMarketStatus();
    
    // Update every minute
    this.marketStatusInterval = setInterval(() => {
      this.updateMarketStatus();
    }, 60000);
    
    console.log('📊 Market status monitoring started');
  }

  /**
   * Stop market status monitoring
   */
  stopMarketStatusMonitoring() {
    if (this.marketStatusInterval) {
      clearInterval(this.marketStatusInterval);
      this.marketStatusInterval = null;
      console.log('📊 Market status monitoring stopped');
    }
  }

  /**
   * Get trading calendar information
   */
  getTradingCalendar() {
    const now = new Date();
    const nepaliTime = new Date(now.getTime() + (5.75 * 60 * 60 * 1000));
    
    return {
      currentTime: nepaliTime,
      tradingDays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
      tradingHours: {
        open: '11:00 AM',
        close: '3:00 PM',
        preMarket: '10:00 AM - 11:00 AM',
        afterHours: '3:00 PM - 5:00 PM'
      },
      timezone: 'Nepal Standard Time (UTC+5:45)',
      weekends: ['Friday', 'Saturday']
    };
  }

  /**
   * Check if market is currently open
   */
  isMarketOpen() {
    return this.getMarketStatus().isTrading;
  }

  /**
   * Get detailed market timing information
   */
  getMarketTimingInfo() {
    const status = this.getMarketStatus();
    const calendar = this.getTradingCalendar();
    
    return {
      ...status,
      ...calendar,
      summary: {
        isOpen: status.isTrading,
        currentStatus: status.text,
        nextEvent: status.isTrading ? 
          `Market closes in ${status.timeUntilClose}` : 
          `Market opens ${status.timeUntilOpen ? `in ${status.timeUntilOpen}` : `on ${status.nextTradingDay}`}`
      }
    };
  }
}