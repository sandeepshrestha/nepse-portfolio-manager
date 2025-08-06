/**
 * Data Formatting Utilities
 * Handles all data formatting for display purposes
 */
export class DataFormatters {
  
  /**
   * Format currency values
   */
  static formatCurrency(amount, currency = 'NPR', decimals = 2) {
    if (amount === null || amount === undefined || isNaN(amount)) {
      return `${currency} 0.00`;
    }
    
    const num = parseFloat(amount);
    return `${currency} ${num.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    })}`;
  }

  /**
   * Format percentage values
   */
  static formatPercentage(value, decimals = 2, includeSign = true) {
    if (value === null || value === undefined || isNaN(value)) {
      return '0.00%';
    }
    
    const num = parseFloat(value);
    const sign = includeSign && num > 0 ? '+' : '';
    
    return `${sign}${num.toFixed(decimals)}%`;
  }

  /**
   * Format large numbers with K, M, B suffixes
   */
  static formatLargeNumber(num, decimals = 1) {
    if (num === null || num === undefined || isNaN(num)) {
      return '0';
    }
    
    const absNum = Math.abs(parseFloat(num));
    const sign = num < 0 ? '-' : '';
    
    if (absNum >= 1e9) {
      return `${sign}${(absNum / 1e9).toFixed(decimals)}B`;
    } else if (absNum >= 1e6) {
      return `${sign}${(absNum / 1e6).toFixed(decimals)}M`;
    } else if (absNum >= 1e3) {
      return `${sign}${(absNum / 1e3).toFixed(decimals)}K`;
    } else {
      return `${sign}${absNum.toFixed(decimals)}`;
    }
  }

  /**
   * Format stock symbols
   */
  static formatSymbol(symbol) {
    if (!symbol) return '';
    return symbol.toString().toUpperCase().trim();
  }

  /**
   * Format company names
   */
  static formatCompanyName(name, maxLength = 50) {
    if (!name) return '';
    
    const cleanName = name.toString().trim();
    if (cleanName.length <= maxLength) {
      return cleanName;
    }
    
    return cleanName.substring(0, maxLength - 3) + '...';
  }

  /**
   * Format dates
   */
  static formatDate(date, format = 'short') {
    if (!date) return '';
    
    const dateObj = date instanceof Date ? date : new Date(date);
    
    if (isNaN(dateObj.getTime())) {
      return 'Invalid Date';
    }
    
    switch (format) {
      case 'short':
        return dateObj.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        });
      
      case 'long':
        return dateObj.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric'
        });
      
      case 'time':
        return dateObj.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
      
      case 'datetime':
        return dateObj.toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      
      default:
        return dateObj.toLocaleDateString();
    }
  }

  /**
   * Format time duration
   */
  static formatDuration(seconds) {
    if (!seconds || seconds < 0) return '0s';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  }

  /**
   * Format market status
   */
  static formatMarketStatus(status) {
    const statusMap = {
      'open': { text: 'Market Open', class: 'success', icon: '🟢' },
      'closed': { text: 'Market Closed', class: 'error', icon: '🔴' },
      'pre-market': { text: 'Pre-Market', class: 'warning', icon: '🟡' },
      'after-hours': { text: 'After Hours', class: 'warning', icon: '🟡' },
      'weekend': { text: 'Weekend', class: 'neutral', icon: '⚪' }
    };
    
    return statusMap[status] || statusMap['closed'];
  }

  /**
   * Format sector names
   */
  static formatSector(sector) {
    if (!sector) return 'Others';
    
    const sectorMap = {
      'banking': 'Banking',
      'hydropower': 'Hydropower',
      'insurance': 'Insurance',
      'finance': 'Finance',
      'microfinance': 'Microfinance',
      'manufacturing': 'Manufacturing',
      'hotels': 'Hotels & Tourism',
      'hotels & tourism': 'Hotels & Tourism',
      'others': 'Others'
    };
    
    const lowerSector = sector.toString().toLowerCase();
    return sectorMap[lowerSector] || sector;
  }

  /**
   * Format price change with color coding
   */
  static formatPriceChange(change, changePercent) {
    if (change === null || change === undefined || isNaN(change)) {
      return {
        text: '0.00 (0.00%)',
        class: 'neutral',
        isPositive: false,
        isNegative: false
      };
    }
    
    const changeNum = parseFloat(change);
    const percentNum = parseFloat(changePercent || 0);
    
    const sign = changeNum > 0 ? '+' : '';
    const text = `${sign}${changeNum.toFixed(2)} (${sign}${percentNum.toFixed(2)}%)`;
    
    return {
      text,
      class: changeNum > 0 ? 'positive' : (changeNum < 0 ? 'negative' : 'neutral'),
      isPositive: changeNum > 0,
      isNegative: changeNum < 0,
      isNeutral: changeNum === 0
    };
  }

  /**
   * Format table cell data
   */
  static formatTableCell(value, type = 'text') {
    if (value === null || value === undefined) {
      return { text: '-', class: 'neutral' };
    }
    
    switch (type) {
      case 'currency':
        return { text: this.formatCurrency(value), class: 'currency' };
      
      case 'percentage':
        const num = parseFloat(value);
        return {
          text: this.formatPercentage(value),
          class: num > 0 ? 'positive' : (num < 0 ? 'negative' : 'neutral')
        };
      
      case 'change':
        const changeData = this.formatPriceChange(value.change, value.changePercent);
        return {
          text: changeData.text,
          class: changeData.class
        };
      
      case 'symbol':
        return { text: this.formatSymbol(value), class: 'symbol' };
      
      case 'company':
        return { text: this.formatCompanyName(value), class: 'company' };
      
      case 'number':
        return { text: parseFloat(value).toLocaleString(), class: 'number' };
      
      default:
        return { text: value.toString(), class: 'text' };
    }
  }

  /**
   * Format risk level
   */
  static formatRiskLevel(percentage) {
    if (percentage === null || percentage === undefined || isNaN(percentage)) {
      return { level: 'Unknown', class: 'neutral', color: '#666' };
    }
    
    const pct = Math.abs(parseFloat(percentage));
    
    if (pct <= 2) {
      return { level: 'Very Low', class: 'success', color: '#22c55e' };
    } else if (pct <= 5) {
      return { level: 'Low', class: 'success-light', color: '#84cc16' };
    } else if (pct <= 10) {
      return { level: 'Medium', class: 'warning', color: '#eab308' };
    } else if (pct <= 20) {
      return { level: 'High', class: 'error-light', color: '#f97316' };
    } else {
      return { level: 'Very High', class: 'error', color: '#ef4444' };
    }
  }

  /**
   * Format validation errors
   */
  static formatValidationErrors(errors) {
    if (!errors || !Array.isArray(errors) || errors.length === 0) {
      return '';
    }
    
    return errors.map(error => `• ${error}`).join('\n');
  }

  /**
   * Format API response status
   */
  static formatAPIStatus(status, message = '') {
    const statusMap = {
      'success': { icon: '✅', class: 'success' },
      'error': { icon: '❌', class: 'error' },
      'warning': { icon: '⚠️', class: 'warning' },
      'loading': { icon: '🔄', class: 'loading' },
      'info': { icon: 'ℹ️', class: 'info' }
    };
    
    const statusInfo = statusMap[status] || statusMap['info'];
    
    return {
      ...statusInfo,
      message: message || status,
      fullText: `${statusInfo.icon} ${message || status}`
    };
  }

  /**
   * Format search results
   */
  static formatSearchResults(query, results, maxResults = 10) {
    if (!results || results.length === 0) {
      return {
        query,
        count: 0,
        results: [],
        message: `No results found for "${query}"`
      };
    }
    
    const limitedResults = results.slice(0, maxResults);
    const hasMore = results.length > maxResults;
    
    return {
      query,
      count: results.length,
      displayedCount: limitedResults.length,
      results: limitedResults,
      hasMore,
      message: hasMore ? 
        `Showing ${limitedResults.length} of ${results.length} results` :
        `Found ${results.length} result${results.length === 1 ? '' : 's'}`
    };
  }

  /**
   * Create formatted tooltip text
   */
  static createTooltip(title, data) {
    let tooltip = `${title}\n`;
    
    if (Array.isArray(data)) {
      data.forEach(item => {
        tooltip += `• ${item}\n`;
      });
    } else if (typeof data === 'object') {
      Object.keys(data).forEach(key => {
        tooltip += `• ${key}: ${data[key]}\n`;
      });
    } else {
      tooltip += data.toString();
    }
    
    return tooltip.trim();
  }

  /**
   * Sanitize HTML content
   */
  static sanitizeHTML(str) {
    if (!str) return '';
    
    const temp = document.createElement('div');
    temp.textContent = str;
    return temp.innerHTML;
  }

  /**
   * Format file sizes
   */
  static formatFileSize(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  }

  /**
   * Format loading states
   */
  static formatLoadingState(isLoading, loadingText = 'Loading...', defaultText = '') {
    return isLoading ? loadingText : defaultText;
  }

  /**
   * Format empty states
   */
  static formatEmptyState(isEmpty, emptyText = 'No data available', data = null) {
    if (isEmpty || !data || (Array.isArray(data) && data.length === 0)) {
      return {
        isEmpty: true,
        text: emptyText,
        show: true
      };
    }
    
    return {
      isEmpty: false,
      text: '',
      show: false
    };
  }
}