/**
 * NEPSE API Service
 * Handles all interactions with NEPSE (Nepal Stock Exchange) APIs
 */
export class NepseAPI {
  constructor() {
    this.apiBaseUrl = 'https://nepalstock.onrender.com';
    this.fallbackApiUrl = 'https://nepseapi.surajrimal.dev';
    this.companiesList = [];
    this.stockDatabase = {};
    this.isLoading = false;
  }

  /**
   * Load companies from NEPSE API with fallback mechanisms
   */
  async loadCompaniesFromAPI() {
    this.isLoading = true;
    console.log('🔄 Loading companies from NEPSE API...');

    const apiEndpoints = [
      `${this.apiBaseUrl}/security?nonDelisted=true`,
      `https://api.allorigins.win/get?url=${encodeURIComponent(this.apiBaseUrl + '/security?nonDelisted=true')}`,
      `https://corsproxy.io/?${encodeURIComponent(this.apiBaseUrl + '/security?nonDelisted=true')}`
    ];

    for (const endpoint of apiEndpoints) {
      try {
        console.log(`Trying API endpoint: ${endpoint}`);
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);
        
        const response = await fetch(endpoint, {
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
        
        // Handle CORS proxy responses
        if (data.contents) {
          data = JSON.parse(data.contents);
        }
        
        if (Array.isArray(data) && data.length > 0) {
          this.processCompaniesData(data);
          console.log(`✅ Successfully loaded ${this.companiesList.length} companies from NEPSE`);
          this.isLoading = false;
          return true;
        }
        
      } catch (error) {
        console.warn(`API endpoint failed: ${error.message}`);
      }
    }
    
    // If all APIs fail, load fallback data
    this.loadFallbackData();
    this.isLoading = false;
    return false;
  }

  /**
   * Process raw company data from API
   */
  processCompaniesData(data) {
    this.companiesList = data
      .filter(company => company.symbol && company.securityName && company.activeStatus === 'A')
      .map(company => ({
        id: company.id,
        symbol: company.symbol,
        securityName: company.securityName,
        sector: this.getSectorFromSymbol(company.symbol),
        activeStatus: company.activeStatus
      }))
      .sort((a, b) => a.symbol.localeCompare(b.symbol));

    // Build stock database for quick lookups
    this.stockDatabase = {};
    this.companiesList.forEach(company => {
      this.stockDatabase[company.symbol] = {
        ...company,
        currentPrice: 0,
        change: 0,
        changePercent: 0,
        volume: 0,
        turnover: 0
      };
    });
  }

  /**
   * Classify company sector based on symbol patterns
   */
  getSectorFromSymbol(symbol) {
    const bankSymbols = ['NABIL', 'NBL', 'NICA', 'EBL', 'SCBL', 'HBL', 'KBL', 'LBBL', 'MBL', 'PRVU', 'GBIME', 'CBL', 'SBL', 'SANIMA', 'MACRO', 'NMB', 'PCBL', 'LBL', 'SHINE', 'MEGA'];
    const hydroSymbols = ['CHCL', 'NHPC', 'SHPC', 'AKPL', 'BPCL', 'UPPER', 'NYADI', 'MHNL', 'RHPL', 'SJCL', 'UNHPL', 'USHEC', 'RADHI', 'RRHP', 'RURU', 'DHPL', 'HURJA', 'JOSHI', 'ARUN', 'API'];
    const insuranceSymbols = ['NLIC', 'NICL', 'EIC', 'PRIN', 'SICL', 'IGI', 'RBIC', 'UIC', 'AIL', 'GIC', 'PICL', 'HEI', 'ALICL', 'JLIC', 'GLICL', 'PLIC', 'RLICL', 'SLICL', 'ULICL', 'NLICL'];
    const financeSymbols = ['CFCL', 'GFCL', 'GUFL', 'ICFC', 'JSLBB', 'MFIL', 'NIFRA', 'SIFC', 'UFL'];
    const microfinanceSymbols = ['CBBL', 'DDBL', 'FOWAD', 'GMFBS', 'JBBL', 'KMCDB', 'MLBL', 'MMFDB', 'NABBC', 'NUBL', 'RMDC', 'SMFDB'];
    
    if (bankSymbols.includes(symbol)) return 'Banking';
    if (hydroSymbols.includes(symbol)) return 'Hydropower';
    if (insuranceSymbols.includes(symbol)) return 'Insurance';
    if (financeSymbols.includes(symbol)) return 'Finance';
    if (microfinanceSymbols.includes(symbol)) return 'Microfinance';
    if (symbol === 'UNL') return 'Manufacturing';
    if (['CGH', 'OHL', 'SHL', 'TRH', 'YHL'].includes(symbol)) return 'Hotels & Tourism';
    
    return 'Others';
  }

  /**
   * Load fallback data when API is unavailable
   */
  loadFallbackData() {
    console.log('📊 Loading fallback company data...');
    
    const fallbackCompanies = [
      { symbol: 'NABIL', securityName: 'Nabil Bank Limited', sector: 'Banking' },
      { symbol: 'NBL', securityName: 'Nepal Bank Limited', sector: 'Banking' },
      { symbol: 'NICA', securityName: 'NIC Asia Bank Ltd.', sector: 'Banking' },
      { symbol: 'EBL', securityName: 'Everest Bank Limited', sector: 'Banking' },
      { symbol: 'SCBL', securityName: 'Standard Chartered Bank Limited', sector: 'Banking' },
      { symbol: 'HBL', securityName: 'Himalayan Bank Limited', sector: 'Banking' },
      { symbol: 'KBL', securityName: 'Kumari Bank Limited', sector: 'Banking' },
      { symbol: 'LBBL', securityName: 'Laxmi Bank Limited', sector: 'Banking' },
      { symbol: 'MBL', securityName: 'Machhapuchhre Bank Limited', sector: 'Banking' },
      { symbol: 'PRVU', securityName: 'Prabhu Bank Limited', sector: 'Banking' },
      { symbol: 'CHCL', securityName: 'Chilime Hydropower Company Limited', sector: 'Hydropower' },
      { symbol: 'NHPC', securityName: 'National Hydro Power Company Limited', sector: 'Hydropower' },
      { symbol: 'UPPER', securityName: 'Upper Tamakoshi Hydropower Ltd', sector: 'Hydropower' },
      { symbol: 'AKPL', securityName: 'Arun Kabeli Power Ltd.', sector: 'Hydropower' },
      { symbol: 'BPCL', securityName: 'Butwal Power Company Limited', sector: 'Hydropower' },
      { symbol: 'NLIC', securityName: 'Nepal Life Insurance Co. Ltd.', sector: 'Insurance' },
      { symbol: 'NICL', securityName: 'Nepal Insurance Co. Ltd.', sector: 'Insurance' },
      { symbol: 'EIC', securityName: 'Everest Insurance Company Limited', sector: 'Insurance' },
      { symbol: 'PRIN', securityName: 'Prabhu Insurance Ltd.', sector: 'Insurance' },
      { symbol: 'SICL', securityName: 'Shikhar Insurance Co. Ltd.', sector: 'Insurance' },
      { symbol: 'UNL', securityName: 'Unilever Nepal Limited', sector: 'Manufacturing' },
      { symbol: 'CBBL', securityName: 'Civil Bank Limited', sector: 'Microfinance' },
      { symbol: 'DDBL', securityName: 'Deprosc Development Bank Limited', sector: 'Microfinance' },
      { symbol: 'CFCL', securityName: 'Central Finance Co. Ltd.', sector: 'Finance' },
      { symbol: 'GFCL', securityName: 'Goodwill Finance Limited', sector: 'Finance' },
      { symbol: 'CGH', securityName: 'Chandragiri Hills Limited', sector: 'Hotels & Tourism' },
      { symbol: 'OHL', securityName: 'Oriental Hotel Limited', sector: 'Hotels & Tourism' },
      { symbol: 'SHL', securityName: 'Soaltee Hotel Limited', sector: 'Hotels & Tourism' },
    ];

    this.companiesList = fallbackCompanies.map((company, index) => ({
      id: index + 1,
      ...company,
      activeStatus: 'A'
    }));

    // Build stock database
    this.stockDatabase = {};
    this.companiesList.forEach(company => {
      this.stockDatabase[company.symbol] = {
        ...company,
        currentPrice: 0,
        change: 0,
        changePercent: 0,
        volume: 0,
        turnover: 0
      };
    });

    console.log(`📊 Loaded ${this.companiesList.length} fallback companies`);
  }

  /**
   * Get all companies
   */
  getAllCompanies() {
    return this.companiesList;
  }

  /**
   * Get company by symbol
   */
  getCompany(symbol) {
    return this.stockDatabase[symbol] || null;
  }

  /**
   * Search companies by query
   */
  searchCompanies(query) {
    const queryLower = query.toLowerCase();
    return this.companiesList.filter(company =>
      company.symbol.toLowerCase().includes(queryLower) ||
      company.securityName.toLowerCase().includes(queryLower)
    );
  }

  /**
   * Get companies by sector
   */
  getCompaniesBySector(sector) {
    return this.companiesList.filter(company => company.sector === sector);
  }

  /**
   * Get all sectors
   */
  getAllSectors() {
    const sectors = [...new Set(this.companiesList.map(company => company.sector))];
    return sectors.sort();
  }
}