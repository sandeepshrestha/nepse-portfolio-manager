# NEPSE Portfolio Manager

## Overview
This is a comprehensive web-based portfolio management application specifically designed for the Nepal Stock Exchange (NEPSE). It features live API integration with all 367 NEPSE securities, advanced searchable dropdowns, real-time company data, and sophisticated portfolio analytics with interactive charts.

### Key Features
- **Live NEPSE Data**: Real-time integration with 367+ NEPSE companies
- **Advanced Search**: Searchable dropdowns with full-text search capabilities
- **Complete Company Database**: Access to all banking, insurance, hydropower, and other NEPSE sectors
- **Portfolio Analytics**: Comprehensive performance tracking and risk analysis
- **Responsive Design**: Mobile-optimized interface with dark/light mode support

## Application Structure

### Core Files
- `index.html` - Main HTML file with complete UI structure
- `app.js` - Main JavaScript application logic (NEPSEPortfolioManager class)
- `style.css` - Comprehensive CSS styling with design system and responsive layout

### Architecture
The application is built as a single-page application (SPA) using vanilla JavaScript with the following key components:

- **NEPSEPortfolioManager Class**: Main application controller
- **Tab-based Navigation**: Overview, Holdings, Calculator, Watchlist, Analytics
- **Modal System**: For adding/editing holdings and watchlist items
- **Chart Integration**: Uses Chart.js for data visualization
- **Responsive Design**: Mobile-friendly layout with CSS Grid and Flexbox

## Key Features

### 1. Portfolio Overview
- Total portfolio value and P&L tracking
- Sector allocation pie chart
- Performance overview bar chart
- Key metrics dashboard

### 2. Holdings Management  
- Add, edit, and delete stock holdings
- Track buy price, current price, stop loss, and target prices
- Real-time P&L calculations
- Detailed holdings table with all relevant data

### 3. Watchlist
- Monitor stocks without owning them
- Quick add to portfolio functionality
- Stock price and change tracking
- Sector categorization

### 4. Position Size Calculator
- Risk-based position sizing
- Calculate optimal share quantity based on portfolio value and risk percentage
- Entry price and stop loss validation

### 5. Risk/Reward Calculator
- Calculate risk-to-reward ratios
- Validate entry, stop loss, and target prices
- Investment decision support

### 6. Analytics
- Portfolio summary with key metrics
- Top performers analysis
- Sector performance charts
- Risk analysis (sector concentration, stop loss coverage)

## Stock Database
The application features comprehensive integration with live NEPSE data, providing access to all 367 securities:

### API Integration
- **Primary API**: `https://nepalstock.onrender.com/security?nonDelisted=true`
- **Complete Dataset**: 367 total securities from NEPSE
- **Active Companies**: 340+ active companies (Status: "A")
- **Real-time Loading**: Dynamic company loading on application startup
- **Smart Fallback**: 10 major NEPSE stocks as backup when API is unavailable
- **Error Resilience**: Comprehensive error handling and offline mode

### Advanced Search Features
- **Searchable Dropdowns**: Custom-built searchable interface replacing standard HTML selects
- **Full-text Search**: Search by symbol, company name, or sector
- **Smart Filtering**: Real-time results as you type
- **Performance Optimized**: Shows 150 companies initially, expandable to all 367
- **Keyboard Navigation**: Arrow keys, Enter, Escape support
- **"Show All" Feature**: Button to display complete company list

### Complete Company Coverage
- **Total Securities**: 367 (including bonds and debentures)
- **Commercial Banks**: 20 major banks (NABIL, NBL, NICA, EBL, etc.)
- **Development Banks**: 12 institutions
- **Insurance Companies**: 45 life and non-life insurers
- **Hydropower**: 85+ power generation companies
- **Microfinance**: 60+ microfinance institutions
- **Manufacturing**: 15+ companies including UNL
- **Hotels & Tourism**: 8 hospitality companies
- **Finance Companies**: 25+ finance and leasing
- **Investment Funds**: 10+ mutual funds and investment trusts
- **Bonds & Debentures**: 70+ government and corporate securities

### Company Data Structure
Each company from the API includes:
- `id`: Unique numeric identifier
- `symbol`: Stock symbol (e.g., "NABIL", "NBL", "NICA")
- `securityName`: Full company name
- `activeStatus`: "A" for active, "S" for suspended
- Auto-classified `sector` based on comprehensive symbol pattern matching

## How to Run

### Development/Local Server
Since this is a static web application, you can run it in several ways:

1. **Simple HTTP Server (Python)**:
   ```bash
   python -m http.server 8000
   ```
   Then open http://localhost:8000

2. **Node.js HTTP Server**:
   ```bash
   npx http-server -p 8000
   ```

3. **Live Server (VS Code Extension)**:
   Right-click on index.html and select "Open with Live Server"

4. **Direct File Access**:
   Simply open `index.html` in a web browser (some features may be limited due to CORS restrictions)

### Production Deployment
Deploy the three files (index.html, app.js, style.css) to any static web hosting service:
- GitHub Pages
- Netlify
- Vercel
- AWS S3 + CloudFront
- Any web server

## Dependencies

### External Libraries
- **Chart.js**: Loaded via CDN for data visualization
  ```html
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  ```

### Fonts
- **FKGroteskNeue**: Custom font loaded from CDN
- **Fallbacks**: Geist, Inter, system fonts

## Code Structure

### Main Class: NEPSEPortfolioManager
```javascript
class NEPSEPortfolioManager {
    constructor()                    // Initialize with API endpoints and searchable dropdowns
    async init()                     // Async setup with API loading and error handling
    loadCompaniesFromAPI()           // Fetch live data from NEPSE API (367 companies)
    loadFallbackData()               // Load backup data if API fails
    loadMockPriceData()              // Generate realistic price data for demo
    getSectorFromSymbol()            // Auto-classify company sectors with comprehensive patterns
    updateStockDropdowns()           // Initialize advanced searchable dropdowns
    initializeSearchableDropdown()   // Create custom searchable dropdown components
    showAllCompanies()               // Display all 367 companies in dropdown
    showLoadingState()               // Display loading indicators during API calls
    hideLoadingState()               // Hide loading indicators
    showApiError()                   // Handle API error states with user feedback
    // ... portfolio management and calculation methods
}
```

### Key Methods
- **Advanced API Integration**: `loadCompaniesFromAPI()`, `loadFallbackData()`, `showApiError()`
- **Searchable UI Components**: `initializeSearchableDropdown()`, `showAllCompanies()`, `updateStockDropdowns()`
- **Portfolio Management**: `addHolding()`, `editHolding()`, `deleteHolding()`
- **Watchlist Management**: `addToWatchlist()`, `removeFromWatchlist()`
- **Financial Calculations**: `calculatePosition()`, `calculateRiskReward()`
- **Data Rendering**: `renderHoldings()`, `renderWatchlist()`, `renderAnalytics()`
- **Interactive Charts**: `renderSectorChart()`, `renderPerformanceChart()`
- **UI State Management**: `showLoadingState()`, `hideLoadingState()`
- **Debug Tools**: Global debug methods for testing and verification

## Data Storage
- **Company Data**: Fetched from live NEPSE API on startup
- **Portfolio Data**: In-memory storage with sample holdings
- **Price Data**: Mock realistic prices (production would use live market data API)
- **Persistence Options**: LocalStorage for client-side, backend API for multi-device sync

### API Error Handling
- **Graceful Degradation**: Falls back to offline data if API fails
- **Loading States**: Shows loading indicators during API calls
- **Error Notifications**: Displays error status to users
- **Timeout Handling**: 10-second timeout for API requests
- **Retry Logic**: Future enhancement for automatic retries

## Browser Compatibility
- Modern browsers with ES6 support
- Chart.js compatibility requirements
- CSS Grid and Flexbox support
- Responsive design for mobile devices

## Customization

### Using the Search Features
The application now provides multiple ways to find companies:

1. **Quick Search**: Type any part of symbol or company name
```
"NABIL" → Nabil Bank Limited
"Nepal Bank" → NBL - Nepal Bank Limited  
"Insurance" → All insurance companies
"Hydro" → All hydropower companies
```

2. **Browse Companies**: Click dropdown to see first 150 companies alphabetically

3. **Show All**: Click "Show All Companies" button to see complete list of 367 securities

4. **Keyboard Navigation**: Use arrow keys, Enter to select, Escape to close

### Adding New Sector Classifications
To improve automatic sector detection, update `getSectorFromSymbol()` method:

```javascript
const bankSymbols = ['NABIL', 'NBL', 'NICA', 'EBL', 'SCBL', 'NEW_BANK'];
const hydroSymbols = ['CHCL', 'UPPER', 'BPCL', 'AKPL', 'NEW_HYDRO'];
const insuranceSymbols = ['NLIC', 'NICL', 'EIC', 'NEW_INSURANCE'];
// ... add new symbols to appropriate sector arrays
```

### Debug and Testing Tools
Global debug methods available in browser console:
```javascript
// View all companies
debugNEPSE.showAllCompanies()

// Get total count  
debugNEPSE.getTotalCount()

// Search for specific companies
debugNEPSE.searchCompanies("bank")
debugNEPSE.searchCompanies("NBL")
```

### Styling Modifications
The CSS uses a comprehensive design system with CSS custom properties (variables) for easy theming:
- Colors: Modify `:root` variables
- Spacing: Adjust `--space-*` variables  
- Typography: Update `--font-*` variables
- Dark mode support included

### Feature Extensions
- **Real-time Price Updates**: Integration with live market data APIs
- **Advanced Charting**: Technical indicators and candlestick charts
- **Historical Data**: Portfolio performance tracking over time
- **Export Functionality**: PDF reports, CSV data export
- **Alerts System**: Email/SMS notifications for price targets
- **Broker Integration**: Direct trading through broker APIs
- **Multi-portfolio Support**: Manage multiple investment portfolios

## Performance Considerations
- **Lightweight Architecture**: Vanilla JavaScript with minimal dependencies
- **Efficient Layouts**: CSS Grid and Flexbox for responsive design
- **Optimized Charts**: Chart.js for fast data visualization
- **Smart Loading**: Progressive loading with fallback strategies
- **Error Resilience**: Graceful handling of API failures
- **Mobile Performance**: Optimized for mobile devices and slow connections

## API Limitations & Considerations
- **Educational Use**: Current APIs are for educational/research purposes only
- **Rate Limiting**: API calls may be rate-limited
- **Data Accuracy**: No guarantee of real-time accuracy for unofficial APIs
- **Commercial Use**: Requires proper licensing from NEPSE for commercial applications
- **Fallback Required**: Always maintain offline fallback for critical functionality

## Documentation Files

### NEPSE_COMPLETE_LIST.md
Complete documentation of all 367 NEPSE securities including:
- Full company listings organized by sector
- Banking, Insurance, Hydropower, Microfinance sectors
- Manufacturing, Hotels, Finance, Investment companies
- Bonds and Debentures listing
- Company IDs, symbols, names, and status
- Search examples and usage instructions

### NEPSE_COMPANIES_LIST.md  
Sector-organized summary of major NEPSE companies with practical examples for portfolio management use.

## Future Enhancements
- **Official NEPSE API**: Migration to official licensed data feeds
- **Real-time Price Data**: Live market prices via WebSocket connections
- **Enhanced Search**: Fuzzy search, sector filtering, market cap sorting
- **User Authentication**: Personal accounts and data persistence
- **Advanced Analytics**: Risk metrics, performance attribution, benchmarking
- **Mobile App**: React Native or Flutter mobile application
- **Trading Integration**: Direct buy/sell orders through licensed brokers
- **AI Portfolio Insights**: Machine learning recommendations
- **Market Alerts**: Price target and news notifications
- **Historical Charts**: Technical analysis with indicators
- **Portfolio Comparison**: Benchmark against NEPSE index
- **Export Features**: PDF reports, CSV data export