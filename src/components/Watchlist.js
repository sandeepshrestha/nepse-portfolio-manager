/**
 * Watchlist Component
 * Handles watchlist rendering and interactions
 */
import { DataFormatters } from '../utils/formatters.js';

export class Watchlist {
  constructor(portfolio) {
    this.portfolio = portfolio;
  }

  /**
   * Render watchlist grid
   */
  render() {
    const container = document.getElementById('watchlist-grid');
    if (!container) return;

    if (this.portfolio.watchlist.length === 0) {
      container.innerHTML = this.renderEmptyState();
      return;
    }

    container.innerHTML = this.portfolio.watchlist.map((stock, index) => {
      return this.renderWatchlistCard(stock, index);
    }).join('');
  }

  /**
   * Render empty state
   */
  renderEmptyState() {
    return `
      <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: var(--color-text-secondary);">
        <h3>No stocks in watchlist</h3>
        <p>Add stocks to your watchlist to monitor their performance.</p>
        <button class="btn btn--primary" onclick="portfolio.showAddWatchlistModal()">Add to Watchlist</button>
      </div>
    `;
  }

  /**
   * Render watchlist card
   */
  renderWatchlistCard(stock, index) {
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
  }

  /**
   * Update watchlist display
   */
  update() {
    this.render();
  }

  /**
   * Add stock to watchlist
   */
  addStock(stock) {
    // Check if already in watchlist
    if (this.portfolio.watchlist.some(item => item.symbol === stock.symbol)) {
      return { success: false, message: 'Stock is already in your watchlist' };
    }

    const watchlistItem = {
      symbol: stock.symbol,
      securityName: stock.securityName,
      sector: stock.sector,
      currentPrice: stock.currentPrice || 0,
      change: stock.change || 0,
      changePercent: stock.changePercent || 0,
      dateAdded: new Date().toISOString()
    };

    this.portfolio.watchlist.push(watchlistItem);
    this.render();

    return { success: true, message: 'Stock added to watchlist' };
  }

  /**
   * Remove stock from watchlist
   */
  removeStock(index) {
    if (index >= 0 && index < this.portfolio.watchlist.length) {
      const stock = this.portfolio.watchlist[index];
      this.portfolio.watchlist.splice(index, 1);
      this.render();
      return { success: true, message: `${stock.symbol} removed from watchlist` };
    }
    return { success: false, message: 'Invalid stock index' };
  }

  /**
   * Get watchlist summary
   */
  getSummary() {
    const totalStocks = this.portfolio.watchlist.length;
    const gainers = this.portfolio.watchlist.filter(stock => (stock.changePercent || 0) > 0);
    const losers = this.portfolio.watchlist.filter(stock => (stock.changePercent || 0) < 0);
    const unchanged = this.portfolio.watchlist.filter(stock => (stock.changePercent || 0) === 0);

    const sectorCount = {};
    this.portfolio.watchlist.forEach(stock => {
      const sector = stock.sector || 'Others';
      sectorCount[sector] = (sectorCount[sector] || 0) + 1;
    });

    return {
      totalStocks,
      gainers: gainers.length,
      losers: losers.length,
      unchanged: unchanged.length,
      sectorDistribution: sectorCount,
      topGainer: this.getTopGainer(),
      topLoser: this.getTopLoser()
    };
  }

  /**
   * Get top gainer from watchlist
   */
  getTopGainer() {
    if (this.portfolio.watchlist.length === 0) return null;

    return this.portfolio.watchlist.reduce((topGainer, stock) => {
      const currentChange = parseFloat(stock.changePercent || 0);
      const topChange = parseFloat(topGainer?.changePercent || -Infinity);
      
      return currentChange > topChange ? stock : topGainer;
    }, null);
  }

  /**
   * Get top loser from watchlist
   */
  getTopLoser() {
    if (this.portfolio.watchlist.length === 0) return null;

    return this.portfolio.watchlist.reduce((topLoser, stock) => {
      const currentChange = parseFloat(stock.changePercent || 0);
      const topChange = parseFloat(topLoser?.changePercent || Infinity);
      
      return currentChange < topChange ? stock : topLoser;
    }, null);
  }

  /**
   * Search watchlist
   */
  search(query) {
    if (!query || query.trim() === '') return this.portfolio.watchlist;

    const searchTerm = query.toLowerCase().trim();
    
    return this.portfolio.watchlist.filter(stock => 
      stock.symbol.toLowerCase().includes(searchTerm) ||
      stock.securityName.toLowerCase().includes(searchTerm) ||
      (stock.sector || '').toLowerCase().includes(searchTerm)
    );
  }

  /**
   * Sort watchlist
   */
  sort(sortBy = 'symbol', order = 'asc') {
    const sorted = [...this.portfolio.watchlist].sort((a, b) => {
      let aValue, bValue;

      switch (sortBy) {
        case 'symbol':
          aValue = a.symbol || '';
          bValue = b.symbol || '';
          break;
        case 'price':
          aValue = parseFloat(a.currentPrice || 0);
          bValue = parseFloat(b.currentPrice || 0);
          break;
        case 'change':
          aValue = parseFloat(a.changePercent || 0);
          bValue = parseFloat(b.changePercent || 0);
          break;
        case 'sector':
          aValue = a.sector || 'Others';
          bValue = b.sector || 'Others';
          break;
        case 'dateAdded':
          aValue = new Date(a.dateAdded || 0);
          bValue = new Date(b.dateAdded || 0);
          break;
        default:
          aValue = a.symbol || '';
          bValue = b.symbol || '';
      }

      if (typeof aValue === 'string') {
        return order === 'asc' ? 
          aValue.localeCompare(bValue) : 
          bValue.localeCompare(aValue);
      } else {
        return order === 'asc' ? aValue - bValue : bValue - aValue;
      }
    });

    return sorted;
  }

  /**
   * Export watchlist data
   */
  export() {
    return {
      watchlist: this.portfolio.watchlist,
      summary: this.getSummary(),
      exportDate: new Date().toISOString()
    };
  }
}