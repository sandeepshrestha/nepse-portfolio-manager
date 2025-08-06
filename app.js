// NEPSE Portfolio Manager Application
class NEPSEPortfolioManager {
    constructor() {
        this.holdings = [];
        this.watchlist = [];
        this.stockDatabase = {};
        this.companiesList = [];
        this.charts = {};
        this.currentEditingId = null;
        this.apiBaseUrl = 'https://nepalstock.onrender.com';
        this.fallbackApiUrl = 'https://nepseapi.surajrimal.dev';
        this.priceUpdateInterval = null;
        this.lastPriceUpdate = null;
        this.updateFrequency = 15000; // 15 seconds
        this.isUpdatingPrices = false;
        this.countdownTimer = null;
        this.countdownSeconds = 0;
        this.init();
    }

    async init() {
        // Show loading state immediately
        this.showLoadingState();
        
        try {
            await this.loadCompaniesFromAPI();
            this.loadInitialData();
            this.hideLoadingState();
            this.bindEvents();
            this.initializeTabs();
            this.updateDashboard();
            this.renderHoldings();
            this.renderWatchlist();
            this.renderAnalytics();
            this.startPriceUpdates();
        } catch (error) {
            console.error('Initialization error:', error);
            this.showApiError(error.message);
            this.loadFallbackData();
            this.hideLoadingState();
            this.bindEvents();
            this.initializeTabs();
            this.updateDashboard();
            this.renderHoldings();
            this.renderWatchlist();
            this.renderAnalytics();
            this.startPriceUpdates();
        }
    }

    async loadCompaniesFromAPI() {
        let lastError = null;
        
        // List of API endpoints to try (including CORS proxies)
        const apiEndpoints = [
            // Original API
            `${this.apiBaseUrl}/security?nonDelisted=true`,
            // CORS proxy attempts
            `https://api.allorigins.win/get?url=${encodeURIComponent(this.apiBaseUrl + '/security?nonDelisted=true')}`,
            `https://corsproxy.io/?${encodeURIComponent(this.apiBaseUrl + '/security?nonDelisted=true')}`,
            // Alternative NEPSE APIs
            'https://nepseapi.surajrimal.dev/api/securities',
            'https://api.nepse.info/securities'
        ];
        
        for (let i = 0; i < apiEndpoints.length; i++) {
            const apiUrl = apiEndpoints[i];
            console.log(`Trying API endpoint ${i + 1}/${apiEndpoints.length}: ${apiUrl}`);
            
            try {
                // Create timeout signal for better browser compatibility
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout
                
                const response = await fetch(apiUrl, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json',
                        'Content-Type': 'application/json'
                    },
                    signal: controller.signal
                });
                
                clearTimeout(timeoutId);
                
                if (!response.ok) {
                    throw new Error(`API ${i + 1} failed with status: ${response.status} - ${response.statusText}`);
                }
                
                let companies = await response.json();
                
                // Handle CORS proxy responses that wrap the data
                if (companies.contents) {
                    companies = JSON.parse(companies.contents);
                } else if (companies.data) {
                    companies = companies.data;
                }
                
                if (!Array.isArray(companies) || companies.length === 0) {
                    throw new Error(`API ${i + 1} returned invalid or empty data`);
                }
                
                console.log(`✅ Success! Loaded ${companies.length} companies from API endpoint ${i + 1}`);
                
                // Process companies data - be more inclusive
                this.companiesList = companies.filter(company => {
                    const hasSymbol = company.symbol && company.symbol.trim().length > 0;
                const hasName = company.securityName && company.securityName.trim().length > 0;
                const isActive = company.activeStatus === 'A';
                
                if (!isActive) {
                    console.log(`Filtered out ${company.symbol}: activeStatus = ${company.activeStatus}`);
                }
                if (!hasSymbol) {
                    console.log(`Filtered out company: missing symbol`, company);
                }
                if (!hasName) {
                    console.log(`Filtered out ${company.symbol}: missing securityName`, company);
                }
                
                return isActive && hasSymbol && hasName;
            });
            
            console.log(`Filtered to ${this.companiesList.length} active companies with valid data`);
            console.log(`Sample companies:`, this.companiesList.slice(0, 5).map(c => `${c.symbol} - ${c.securityName}`));
            
            // Check for specific companies
            const testSymbols = ['NBL', 'NICA', 'SBL', 'NABIL', 'EBL'];
            testSymbols.forEach(symbol => {
                const found = this.companiesList.find(c => c.symbol === symbol);
                if (found) {
                    console.log(`✓ Found ${symbol}: ${found.securityName}`);
                } else {
                    console.log(`✗ Missing ${symbol} - checking original data...`);
                    const inOriginal = companies.find(c => c.symbol === symbol);
                    if (inOriginal) {
                        console.log(`${symbol} exists in original data:`, inOriginal);
                    } else {
                        console.log(`${symbol} not found in original API data`);
                    }
                }
            });
            
            if (this.companiesList.length === 0) {
                throw new Error('No active companies found in API response');
            }
            
            // Create stock database with default values
            this.stockDatabase = {};
            this.companiesList.forEach(company => {
                this.stockDatabase[company.symbol] = {
                    id: company.id,
                    companyName: company.securityName,
                    symbol: company.symbol,
                    sector: this.getSectorFromSymbol(company.symbol),
                    currentPrice: 0,
                    change: 0,
                    changePercent: 0,
                    activeStatus: company.activeStatus
                };
            });
            
            console.log(`Created database with ${Object.keys(this.stockDatabase).length} stocks`);
            
            // Update dropdowns with new data
            this.updateStockDropdowns();
                return; // Success, exit method
                
            } catch (error) {
                console.warn(`API endpoint ${i + 1} failed:`, error.message);
                lastError = error;
                // Continue to next endpoint
            }
        }
        
        // If all API endpoints fail, throw error to use fallback data
        console.error('All API endpoints failed. Using fallback data.');
        throw new Error(`All ${apiEndpoints.length} API endpoints failed. Last error: ${lastError?.message || 'Unknown error'}`);
    }

    getSectorFromSymbol(symbol) {
        // Basic sector classification based on common patterns
        const bankSymbols = ['NABIL', 'SCBL', 'EBL', 'GBIME', 'KBL', 'BOKL', 'NICA', 'NBL', 'PCBL', 'LBBL', 'PRVU', 'SANIMA', 'MBL', 'CBL', 'KSBBL', 'NCCB', 'SBL', 'ADBL', 'RBCL'];
        const hydroSymbols = ['CHCL', 'UPPER', 'BPCL', 'AKPL', 'SJCL', 'RURU', 'UNHPL', 'HPPL', 'MHNL', 'SSHL', 'ARUN'];
        const insuranceSymbols = ['NLIC', 'NICL', 'ULIL', 'EIC', 'LICN', 'PICL', 'LGIL', 'SICL', 'AIL', 'JLI'];
        const financeSymbols = ['CFCL', 'GFCL', 'NIFRA', 'SIFC', 'MFIL', 'JSLBB', 'GBLBS', 'SLBS', 'SMFDB', 'NUBL'];
        
        if (bankSymbols.includes(symbol)) return 'Banking';
        if (hydroSymbols.includes(symbol)) return 'Hydropower';
        if (insuranceSymbols.includes(symbol)) return 'Insurance';
        if (financeSymbols.includes(symbol)) return 'Finance';
        if (symbol === 'UNL') return 'Manufacturing';
        
        return 'Others';
    }

    updateStockDropdowns() {
        console.log('Updating stock dropdowns with', this.companiesList.length, 'companies');
        
        // Wait a bit to ensure DOM is ready, then only initialize dropdowns that exist
        setTimeout(() => {
            // Check if elements exist before initializing (they might not exist if modals aren't open)
            const stockInput = document.getElementById('stock-symbol-input');
            const watchlistInput = document.getElementById('watchlist-symbol-input');
            
            if (stockInput) {
                this.initializeSearchableDropdown('stock-symbol');
                console.log('Initialized stock-symbol dropdown');
            } else {
                console.log('Stock symbol dropdown elements not found - will initialize when modal opens');
            }
            
            if (watchlistInput) {
                this.initializeSearchableDropdown('watchlist-symbol');
                console.log('Initialized watchlist-symbol dropdown');
            } else {
                console.log('Watchlist symbol dropdown elements not found - will initialize when modal opens');
            }
            
            console.log('Dropdown initialization completed for available elements');
        }, 100);
    }

    initializeSearchableDropdown(baseId) {
        console.log(`Initializing searchable dropdown for: ${baseId}`);
        
        const input = document.getElementById(`${baseId}-input`);
        const dropdown = document.getElementById(`${baseId}-dropdown`);
        const hiddenInput = document.getElementById(baseId);
        
        console.log(`Elements found:`, {
            input: !!input,
            dropdown: !!dropdown, 
            hiddenInput: !!hiddenInput,
            companiesCount: this.companiesList.length
        });
        
        if (!input || !dropdown || !hiddenInput) {
            console.error(`Missing dropdown elements for ${baseId}:`, {
                input: !!input,
                dropdown: !!dropdown,
                hiddenInput: !!hiddenInput
            });
            return;
        }
        
        if (!this.companiesList || this.companiesList.length === 0) {
            console.error('No companies data available for dropdown');
            return;
        }

        let highlightedIndex = -1;
        let filteredCompanies = [];

        // Sort companies by symbol
        const sortedCompanies = this.companiesList.sort((a, b) => a.symbol.localeCompare(b.symbol));
        console.log(`Initializing dropdown ${baseId} with ${sortedCompanies.length} companies`);

        const showDropdown = () => {
            console.log(`[${baseId}] showDropdown called, adding 'show' class`);
            dropdown.classList.add('show');
            console.log(`[${baseId}] Dropdown classes after show:`, dropdown.className);
        };

        const hideDropdown = () => {
            dropdown.classList.remove('show');
            highlightedIndex = -1;
        };

        const filterCompanies = (query) => {
            const queryTrim = query ? query.trim() : '';
            
            if (!queryTrim) {
                // Show first 100 companies when empty - still a lot but manageable
                filteredCompanies = sortedCompanies.slice(0, 100);
                console.log(`Showing first ${filteredCompanies.length} companies (no search query)`);
            } else {
                const queryLower = queryTrim.toLowerCase();
                filteredCompanies = sortedCompanies.filter(company => {
                    const symbolMatch = company.symbol && company.symbol.toLowerCase().includes(queryLower);
                    const nameMatch = company.securityName && company.securityName.toLowerCase().includes(queryLower);
                    return symbolMatch || nameMatch;
                });
                
                // Only limit if there are too many results
                if (filteredCompanies.length > 50) {
                    filteredCompanies = filteredCompanies.slice(0, 50);
                }
                console.log(`Search "${queryTrim}" found ${filteredCompanies.length} companies`);
            }
            
            renderDropdown();
        };

        const renderDropdown = () => {
            console.log(`[${baseId}] renderDropdown called, filtered companies: ${filteredCompanies.length}`);
            if (filteredCompanies.length === 0) {
                dropdown.innerHTML = '<div class="dropdown-empty">No stocks found</div>';
                console.log(`[${baseId}] Showing "no stocks found" message`);
            } else {
                let html = filteredCompanies.map((company, index) => `
                    <div class="dropdown-item ${index === highlightedIndex ? 'highlighted' : ''}" 
                         data-symbol="${company.symbol}" data-index="${index}">
                        <div class="dropdown-item-symbol">${company.symbol}</div>
                        <div class="dropdown-item-name">${company.securityName}</div>
                    </div>
                `).join('');
                
                // Add info about total companies available
                const query = input.value.trim();
                if (!query) {
                    const totalCompanies = sortedCompanies.length;
                    if (totalCompanies > filteredCompanies.length) {
                        html += `<div class="dropdown-info">Showing ${filteredCompanies.length} of ${totalCompanies} companies. 
                                <button class="show-all-btn" onclick="portfolioManager.showAllCompanies('${baseId}')">Show All Companies</button>
                                </div>`;
                    }
                } else {
                    const totalMatches = sortedCompanies.filter(company => 
                        company.symbol.toLowerCase().includes(query.toLowerCase()) ||
                        company.securityName.toLowerCase().includes(query.toLowerCase())
                    ).length;
                    if (totalMatches > filteredCompanies.length) {
                        html += `<div class="dropdown-info">Showing ${filteredCompanies.length} of ${totalMatches} matching companies</div>`;
                    }
                }
                
                dropdown.innerHTML = html;
                
                // Add click event listeners to dropdown items
                dropdown.querySelectorAll('.dropdown-item').forEach(item => {
                    item.addEventListener('click', (e) => {
                        e.preventDefault();
                        const symbol = item.getAttribute('data-symbol');
                        const company = filteredCompanies.find(c => c.symbol === symbol);
                        if (company) {
                            console.log(`[${baseId}] Company selected:`, company.symbol);
                            selectCompany(company);
                        }
                    });
                });
            }
        };

        const selectCompany = (company) => {
            input.value = `${company.symbol} - ${company.securityName}`;
            hiddenInput.value = company.symbol;
            hideDropdown();
            
            // Update current price if available
            const currentPriceInput = document.getElementById('current-price');
            if (currentPriceInput && this.stockDatabase[company.symbol]) {
                currentPriceInput.value = this.stockDatabase[company.symbol].currentPrice;
            }
        };

        // Event listeners
        input.addEventListener('input', (e) => {
            console.log(`[${baseId}] Input event triggered, value: "${e.target.value}"`);
            console.log(`[${baseId}] Companies available: ${this.companiesList.length}`);
            filterCompanies(e.target.value);
            showDropdown();
            highlightedIndex = -1;
            console.log(`[${baseId}] Dropdown should be visible now`);
        });

        input.addEventListener('focus', () => {
            console.log(`[${baseId}] Focus event triggered, value: "${input.value}"`);
            console.log(`[${baseId}] Companies available: ${this.companiesList.length}`);
            
            // Always show companies on focus, even if no search query
            filterCompanies(input.value || '');
            showDropdown();
            console.log(`[${baseId}] Focus - dropdown should be visible now with ${filteredCompanies.length} companies`);
        });

        input.addEventListener('blur', (e) => {
            // Delay hiding to allow clicking on dropdown items
            setTimeout(() => {
                if (!dropdown.contains(document.activeElement)) {
                    hideDropdown();
                }
            }, 150);
        });

        input.addEventListener('keydown', (e) => {
            if (!dropdown.classList.contains('show')) return;

            switch (e.key) {
                case 'ArrowDown':
                    e.preventDefault();
                    highlightedIndex = Math.min(highlightedIndex + 1, filteredCompanies.length - 1);
                    renderDropdown();
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    highlightedIndex = Math.max(highlightedIndex - 1, -1);
                    renderDropdown();
                    break;
                case 'Enter':
                    e.preventDefault();
                    if (highlightedIndex >= 0 && filteredCompanies[highlightedIndex]) {
                        selectCompany(filteredCompanies[highlightedIndex]);
                    }
                    break;
                case 'Escape':
                    hideDropdown();
                    break;
            }
        });

        dropdown.addEventListener('click', (e) => {
            const item = e.target.closest('.dropdown-item');
            if (item) {
                const symbol = item.dataset.symbol;
                const company = sortedCompanies.find(c => c.symbol === symbol);
                if (company) {
                    selectCompany(company);
                }
            }
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!input.contains(e.target) && !dropdown.contains(e.target)) {
                hideDropdown();
            }
        });

        // Mark as initialized
        input.setAttribute('data-dropdown-initialized', 'true');
        
        // Initialize with empty state
        filterCompanies('');
        
        console.log(`Successfully initialized dropdown for ${baseId} with ${sortedCompanies.length} companies`);
        
        // Add a global method to test all companies (for debugging)
        if (baseId === 'stock-symbol' && !window.debugNEPSE) {
            window.debugNEPSE = {
                showAllCompanies: () => {
                    console.log('All available companies:', sortedCompanies.map(c => `${c.symbol} - ${c.securityName}`));
                    return sortedCompanies;
                },
                getTotalCount: () => sortedCompanies.length,
                searchCompanies: (query) => {
                    const results = sortedCompanies.filter(company => 
                        company.symbol.toLowerCase().includes(query.toLowerCase()) ||
                        company.securityName.toLowerCase().includes(query.toLowerCase())
                    );
                    console.log(`Search "${query}" found ${results.length} companies:`, results.map(c => `${c.symbol} - ${c.securityName}`));
                    return results;
                }
            };
            console.log('=== DEBUG COMMANDS AVAILABLE ===');
            console.log('debugNEPSE.checkStatus() - Check overall system status');
            console.log('debugNEPSE.listAllCompanies() - List all companies in console');
            console.log('debugNEPSE.searchCompanies("query") - Search companies');
            console.log('debugNEPSE.getTotalCount() - Get total company count');
            console.log('debugNEPSE.testDropdown() - Test dropdown visibility');
            console.log('debugNEPSE.reinitializeDropdowns() - Reinitialize dropdowns');
            console.log('debugNEPSE.updatePrices() - Manual price update');
            console.log('debugNEPSE.testPriceAPI() - Test all available price API endpoints');
            console.log('debugNEPSE.validateDataFreshness() - Check if data is current/real');
            console.log('debugNEPSE.priceStatus() - Check price update status');
            console.log('debugNEPSE.marketStatus() - Check market status');
            console.log('================================');
            
            // Add method to manually reinitialize dropdowns for debugging
            window.debugNEPSE.reinitializeDropdowns = () => {
                console.log('Manually reinitializing dropdowns...');
                this.updateStockDropdowns();
            };
            
            // Add method to test dropdown visibility
            window.debugNEPSE.testDropdown = (baseId = 'stock-symbol') => {
                const dropdown = document.getElementById(`${baseId}-dropdown`);
                const input = document.getElementById(`${baseId}-input`);
                
                if (!dropdown || !input) {
                    console.error('Dropdown elements not found');
                    return;
                }
                
                // Show API data instead of test data
                if (this.companiesList.length > 0) {
                    const testCompanies = this.companiesList.slice(0, 5);
                    const html = testCompanies.map((company, index) => `
                        <div class="dropdown-item" data-symbol="${company.symbol}" data-index="${index}">
                            <div class="dropdown-item-symbol">${company.symbol}</div>
                            <div class="dropdown-item-name">${company.securityName}</div>
                        </div>
                    `).join('');
                    dropdown.innerHTML = html;
                    dropdown.classList.add('show');
                    console.log(`Showing first 5 companies from API data`);
                } else {
                    dropdown.innerHTML = '<div class="dropdown-empty">No companies loaded from API</div>';
                    dropdown.classList.add('show');
                    console.log('No API data available for testing');
                }
            };
            
            // Add comprehensive debug status method
            window.debugNEPSE.checkStatus = () => {
                console.log('=== NEPSE DROPDOWN DEBUG STATUS ===');
                console.log(`Companies loaded: ${this.companiesList.length}`);
                console.log(`Stock database entries: ${Object.keys(this.stockDatabase).length}`);
                
                // Check dropdown elements
                const stockInput = document.getElementById('stock-symbol-input');
                const stockDropdown = document.getElementById('stock-symbol-dropdown');
                const watchlistInput = document.getElementById('watchlist-symbol-input');
                const watchlistDropdown = document.getElementById('watchlist-symbol-dropdown');
                
                console.log('Element status:');
                console.log(`- Stock input: ${!!stockInput} (initialized: ${stockInput?.hasAttribute('data-dropdown-initialized')})`);
                console.log(`- Stock dropdown: ${!!stockDropdown} (visible: ${stockDropdown?.classList.contains('show')})`);
                console.log(`- Watchlist input: ${!!watchlistInput} (initialized: ${watchlistInput?.hasAttribute('data-dropdown-initialized')})`);
                console.log(`- Watchlist dropdown: ${!!watchlistDropdown} (visible: ${watchlistDropdown?.classList.contains('show')})`);
                
                if (this.companiesList.length > 0) {
                    console.log('First 3 companies:', this.companiesList.slice(0, 3).map(c => `${c.symbol} - ${c.securityName}`));
                }
                console.log('===================================');
                
                return {
                    companiesCount: this.companiesList.length,
                    stockDatabaseCount: Object.keys(this.stockDatabase).length,
                    elements: {
                        stockInput: !!stockInput,
                        stockDropdown: !!stockDropdown,
                        watchlistInput: !!watchlistInput,
                        watchlistDropdown: !!watchlistDropdown
                    }
                };
            };
            
            // Add method to show all companies
            window.debugNEPSE.showAll = (baseId = 'stock-symbol') => {
                this.showAllCompanies(baseId);
            };
            
            // Add price update methods
            window.debugNEPSE.updatePrices = () => {
                console.log('Manually triggering price update...');
                this.manualPriceUpdate();
            };
            
            window.debugNEPSE.testPriceAPI = async () => {
                console.log('🧪 Testing ALL available NEPSE API endpoints...');
                const endpoints = [
                    // 2025 Updated Working APIs
                    { url: 'https://nepalstock-api.herokuapp.com/info', name: 'NEPSE API Heroku - Info' },
                    { url: 'https://nepalstock-api.herokuapp.com/api/security', name: 'NEPSE API Heroku - Security' },
                    { url: 'https://nepalstock-api.herokuapp.com/todaysprice', name: 'NEPSE API Heroku - Todays Price' },
                    
                    // Legacy APIs (may be down)
                    { url: 'http://apinepse.herokuapp.com/', name: 'NepseAPI (Heroku) - Legacy' },
                    { url: 'http://nepstockapi.herokuapp.com/', name: 'NepStock API (ShareSansar) - Legacy' },
                    { url: 'https://nepseapi.surajrimal.dev/Summary', name: 'Suraj NEPSE Summary - Legacy' },
                    { url: 'https://nepseapi.surajrimal.dev/health', name: 'Suraj NEPSE Health - Legacy' },
                    
                    // Old APIs that may not work
                    { url: 'https://nepalstock.onrender.com/security?nonDelisted=true', name: 'NepalStock Security List - Old' },
                    { url: 'https://nepalstock.onrender.com/info', name: 'NepalStock Info - Old' },
                    
                    // Try CORS proxies for the new working ones
                    { url: 'https://api.allorigins.win/get?url=' + encodeURIComponent('https://nepalstock-api.herokuapp.com/api/security'), name: 'NEPSE API via CORS Proxy' },
                ];
                
                for (let i = 0; i < endpoints.length; i++) {
                    const endpoint = endpoints[i];
                    try {
                        console.log(`\n${i + 1}. Testing: ${endpoint.name}`);
                        console.log(`   URL: ${endpoint.url}`);
                        
                        const controller = new AbortController();
                        const timeoutId = setTimeout(() => controller.abort(), 15000);
                        
                        const response = await fetch(endpoint.url, {
                            signal: controller.signal,
                            headers: {
                                'Accept': 'application/json',
                                'Content-Type': 'application/json'
                            }
                        });
                        
                        clearTimeout(timeoutId);
                        
                        if (response.ok) {
                            const data = await response.json();
                            
                            // Handle CORS proxy responses
                            let actualData = data;
                            if (data.contents) {
                                try {
                                    actualData = JSON.parse(data.contents);
                                } catch (e) {
                                    actualData = data;
                                }
                            }
                            
                            console.log(`✅ ${endpoint.name} SUCCESS:`, {
                                status: response.status,
                                dataType: Array.isArray(actualData) ? 'Array' : typeof actualData,
                                length: Array.isArray(actualData) ? actualData.length : (actualData && typeof actualData === 'object' ? Object.keys(actualData).length : 'N/A'),
                                sampleKeys: Array.isArray(actualData) && actualData[0] ? Object.keys(actualData[0]).slice(0, 5) : 
                                          (actualData && typeof actualData === 'object' ? Object.keys(actualData).slice(0, 5) : 'N/A'),
                                sample: Array.isArray(actualData) ? actualData.slice(0, 1) : 
                                       (actualData && typeof actualData === 'object' ? {firstKey: Object.keys(actualData)[0], firstValue: Object.values(actualData)[0]} : actualData)
                            });
                            
                            // Check if data looks current (has recent timestamp or reasonable prices)
                            if (Array.isArray(actualData) && actualData[0]) {
                                const sample = actualData[0];
                                const hasPrice = sample.ltp || sample.lastTradedPrice || sample.currentPrice || sample.closingPrice;
                                const hasSymbol = sample.symbol || sample.stockSymbol;
                                console.log(`   Data Quality: Symbol=${hasSymbol ? '✓' : '✗'}, Price=${hasPrice ? '✓' : '✗'}`);
                            }
                            
                        } else {
                            console.warn(`⚠️ ${endpoint.name} returned status ${response.status}: ${response.statusText}`);
                        }
                    } catch (error) {
                        console.error(`❌ ${endpoint.name} failed:`, error.message);
                    }
                }
                
                console.log('\n🔍 API Test Complete! Check above results for working endpoints with current data.');
            };
            
            window.debugNEPSE.validateDataFreshness = async () => {
                console.log('🕐 Validating data freshness and authenticity...');
                
                // Test multiple APIs and compare their data
                const testApis = [
                    { url: 'https://nepalstock.onrender.com/security?nonDelisted=true', name: 'NepalStock' },
                    { url: 'http://nepstockapi.herokuapp.com/', name: 'ShareSansar', proxy: true },
                ];
                
                const results = {};
                
                for (const api of testApis) {
                    try {
                        let fetchUrl = api.url;
                        if (api.proxy) {
                            fetchUrl = 'https://api.allorigins.win/get?url=' + encodeURIComponent(api.url);
                        }
                        
                        const response = await fetch(fetchUrl, {
                            headers: { 'Accept': 'application/json' }
                        });
                        
                        if (response.ok) {
                            let data = await response.json();
                            if (data.contents) data = JSON.parse(data.contents);
                            
                            if (Array.isArray(data) && data.length > 0) {
                                // Find some major banks to compare prices
                                const testSymbols = ['NABIL', 'NBL', 'NICA', 'EBL', 'SCBL'];
                                const prices = {};
                                
                                testSymbols.forEach(symbol => {
                                    const stock = data.find(s => (s.symbol || s.stockSymbol) === symbol);
                                    if (stock) {
                                        const price = parseFloat(stock.ltp || stock.lastTradedPrice || stock.currentPrice || stock.closingPrice || 0);
                                        if (price > 0) prices[symbol] = price;
                                    }
                                });
                                
                                results[api.name] = {
                                    totalStocks: data.length,
                                    prices: prices,
                                    timestamp: new Date().toLocaleString(),
                                    hasTimestamp: !!(data[0].date || data[0].timestamp || data[0].lastUpdated),
                                    sampleFields: Object.keys(data[0]).slice(0, 8)
                                };
                                
                                console.log(`✅ ${api.name}:`, results[api.name]);
                            }
                        }
                    } catch (error) {
                        console.error(`❌ ${api.name} failed:`, error.message);
                    }
                }
                
                // Compare results
                console.log('\n📊 COMPARISON ANALYSIS:');
                if (Object.keys(results).length >= 2) {
                    const apis = Object.keys(results);
                    const commonSymbols = ['NABIL', 'NBL', 'NICA'];
                    
                    commonSymbols.forEach(symbol => {
                        const prices = apis.map(api => results[api].prices[symbol]).filter(p => p);
                        if (prices.length >= 2) {
                            const diff = Math.abs(prices[0] - prices[1]);
                            const percentDiff = (diff / prices[0]) * 100;
                            console.log(`${symbol}: ${apis[0]}=${prices[0]}, ${apis[1]}=${prices[1]}, Diff=${diff.toFixed(2)} (${percentDiff.toFixed(1)}%)`);
                            
                            if (percentDiff > 5) {
                                console.warn(`⚠️ ${symbol} has significant price difference! Data might be stale.`);
                            }
                        }
                    });
                } else {
                    console.log('Not enough APIs responded to compare data.');
                }
                
                return results;
            };
            
            window.debugNEPSE.priceStatus = () => {
                const status = this.getPriceUpdateStatus();
                console.log('=== PRICE UPDATE STATUS ===');
                console.log(`Active: ${status.isActive}`);
                console.log(`Currently Updating: ${status.isUpdating}`);
                console.log(`Update Frequency: ${status.frequency / 1000}s`);
                console.log(`Last Update: ${status.lastUpdate || 'Never'}`);
                console.log(`Next Update: ${status.nextUpdate || 'N/A'}`);
                console.log('===========================');
                return status;
            };
            
            window.debugNEPSE.marketStatus = () => {
                const status = this.getMarketStatus();
                console.log('=== MARKET STATUS ===');
                console.log(`Status: ${status.status}`);
                console.log(`Text: ${status.text}`);
                console.log(`Class: ${status.className}`);
                
                const now = new Date();
                const nepaliTime = new Date(now.getTime() + (5.75 * 60 * 60 * 1000));
                console.log(`Nepal Time: ${nepaliTime.toLocaleString()}`);
                console.log(`Local Time: ${now.toLocaleString()}`);
                console.log('=====================');
                return status;
            };
            
            // Add method to list all companies in console
            window.debugNEPSE.listAllCompanies = () => {
                console.log('=== ALL NEPSE COMPANIES ===');
                console.log(`Total Companies: ${this.companiesList.length}`);
                console.log('');
                
                if (this.companiesList.length === 0) {
                    console.log('❌ No companies loaded! API might have failed.');
                    return;
                }
                
                // Group by first letter for better organization
                const grouped = {};
                this.companiesList.forEach(company => {
                    const firstLetter = company.symbol.charAt(0).toUpperCase();
                    if (!grouped[firstLetter]) {
                        grouped[firstLetter] = [];
                    }
                    grouped[firstLetter].push(company);
                });
                
                // Sort groups and display
                Object.keys(grouped).sort().forEach(letter => {
                    console.log(`--- ${letter} ---`);
                    grouped[letter]
                        .sort((a, b) => a.symbol.localeCompare(b.symbol))
                        .forEach((company, index) => {
                            console.log(`${index + 1}. ${company.symbol} - ${company.securityName}`);
                        });
                    console.log('');
                });
                
                console.log('=========================');
                return this.companiesList;
            };
            
            // Add method to search companies by name/symbol
            window.debugNEPSE.searchCompanies = (query) => {
                if (!query) {
                    console.log('Usage: debugNEPSE.searchCompanies("search term")');
                    return;
                }
                
                const results = this.companiesList.filter(company => 
                    company.symbol.toLowerCase().includes(query.toLowerCase()) ||
                    company.securityName.toLowerCase().includes(query.toLowerCase())
                );
                
                console.log(`=== SEARCH RESULTS for "${query}" ===`);
                console.log(`Found ${results.length} companies:`);
                results.forEach((company, index) => {
                    console.log(`${index + 1}. ${company.symbol} - ${company.securityName}`);
                });
                console.log('===============================');
                return results;
            };
        }
    }

    ensureDropdownInitialized(baseId) {
        const input = document.getElementById(`${baseId}-input`);
        
        // Check if dropdown is already initialized by looking for event listeners
        if (input && !input.hasAttribute('data-dropdown-initialized')) {
            console.log(`Re-initializing dropdown for ${baseId}`);
            this.initializeSearchableDropdown(baseId);
            input.setAttribute('data-dropdown-initialized', 'true');
        } else if (input) {
            console.log(`Dropdown for ${baseId} already initialized`);
        }
    }

    showAllCompanies(baseId) {
        const dropdown = document.getElementById(`${baseId}-dropdown`);
        const input = document.getElementById(`${baseId}-input`);
        
        console.log(`showAllCompanies called for ${baseId}`);
        
        if (!dropdown || !this.companiesList) {
            console.error('Cannot show all companies - missing elements or data');
            return;
        }
        
        // Show all companies
        const allCompanies = this.companiesList.sort((a, b) => a.symbol.localeCompare(b.symbol));
        console.log(`Displaying all ${allCompanies.length} companies`);
        
        const html = allCompanies.map((company, index) => `
            <div class="dropdown-item" data-symbol="${company.symbol}" data-index="${index}">
                <div class="dropdown-item-symbol">${company.symbol}</div>
                <div class="dropdown-item-name">${company.securityName}</div>
            </div>
        `).join('') + `<div class="dropdown-info">Showing all ${allCompanies.length} companies</div>`;
        
        dropdown.innerHTML = html;
        dropdown.classList.add('show');
        
        // Re-bind click events for the new items
        dropdown.querySelectorAll('.dropdown-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                
                const symbol = item.dataset.symbol;
                const company = allCompanies.find(c => c.symbol === symbol);
                if (company) {
                    const hiddenInput = document.getElementById(baseId);
                    
                    if (input) input.value = `${company.symbol} - ${company.securityName}`;
                    if (hiddenInput) hiddenInput.value = company.symbol;
                    dropdown.classList.remove('show');
                    
                    // Update current price if available
                    const currentPriceInput = document.getElementById('current-price');
                    if (currentPriceInput && this.stockDatabase[company.symbol]) {
                        currentPriceInput.value = this.stockDatabase[company.symbol].currentPrice;
                    }
                    
                    console.log(`Selected company: ${company.symbol} - ${company.securityName}`);
                }
            });
        });
        
        console.log(`Successfully showing all ${allCompanies.length} companies in dropdown`);
        
        // Add debugging information about API load success  
        console.log('=== API LOAD SUCCESS ===');
        console.log(`Total companies loaded: ${this.companiesList.length}`);
        console.log(`Sample companies:`, this.companiesList.slice(0, 3).map(c => `${c.symbol} - ${c.securityName}`));
        console.log('========================');
    }

    loadFallbackData() {
        console.log('Loading fallback NEPSE companies data...');
        
        // Comprehensive list of major NEPSE companies as fallback
        this.companiesList = [
            // Major Banks
            { id: 131, symbol: 'NABIL', securityName: 'Nabil Bank Limited', activeStatus: 'A' },
            { id: 517, symbol: 'NBL', securityName: 'Nepal Bank Limited', activeStatus: 'A' },
            { id: 139, symbol: 'NICA', securityName: 'NIC Asia Bank Ltd.', activeStatus: 'A' },
            { id: 140, symbol: 'SCBL', securityName: 'Standard Chartered Bank Limited', activeStatus: 'A' },
            { id: 134, symbol: 'EBL', securityName: 'Everest Bank Limited', activeStatus: 'A' },
            { id: 135, symbol: 'GBIME', securityName: 'Global IME Bank Limited', activeStatus: 'A' },
            { id: 137, symbol: 'KBL', securityName: 'Kumari Bank Limited', activeStatus: 'A' },
            { id: 138, symbol: 'LBBL', securityName: 'Laxmi Bank Limited', activeStatus: 'A' },
            { id: 145, symbol: 'SBL', securityName: 'Siddhartha Bank Limited', activeStatus: 'A' },
            { id: 10001, symbol: 'MBL', securityName: 'Machhapuchhre Bank Limited', activeStatus: 'A' },
            { id: 10002, symbol: 'HBL', securityName: 'Himalayan Bank Limited', activeStatus: 'A' },
            { id: 10003, symbol: 'BOKL', securityName: 'Bank of Kathmandu Ltd.', activeStatus: 'A' },
            { id: 10005, symbol: 'PRVU', securityName: 'Prabhu Bank Limited', activeStatus: 'A' },
            { id: 10006, symbol: 'SANIMA', securityName: 'Sanima Bank Limited', activeStatus: 'A' },
            { id: 10007, symbol: 'CBL', securityName: 'Century Commercial Bank Ltd.', activeStatus: 'A' },
            
            // Insurance Companies
            { id: 160, symbol: 'NLIC', securityName: 'Nepal Life Insurance Co. Ltd.', activeStatus: 'A' },
            { id: 161, symbol: 'NICL', securityName: 'Nepal Insurance Co. Ltd.', activeStatus: 'A' },
            { id: 555, symbol: 'NLICL', securityName: 'National Life Insurance Co. Ltd.', activeStatus: 'A' },
            { id: 556, symbol: 'ALICL', securityName: 'Asian Life Insurance Co. Limited', activeStatus: 'A' },
            { id: 557, symbol: 'SLICL', securityName: 'Surya Life Insurance Company Limited', activeStatus: 'A' },
            { id: 559, symbol: 'EIC', securityName: 'Everest Insurance Company Limited', activeStatus: 'A' },
            
            // Hydropower Companies
            { id: 159, symbol: 'CHCL', securityName: 'Chilime Hydropower Company Limited', activeStatus: 'A' },
            { id: 218, symbol: 'UPPER', securityName: 'Upper Tamakoshi Hydropower Ltd', activeStatus: 'A' },
            { id: 158, symbol: 'BPCL', securityName: 'Butwal Power Company Limited', activeStatus: 'A' },
            { id: 10015, symbol: 'AHPC', securityName: 'Arun Valley Hydropower Development Co. Ltd.', activeStatus: 'A' },
            { id: 10017, symbol: 'AKPL', securityName: 'Arun Kabeli Power Ltd.', activeStatus: 'A' },
            { id: 10027, symbol: 'SJCL', securityName: 'Sanjen Jalavidyut Company Ltd.', activeStatus: 'A' },
            { id: 10028, symbol: 'SSHL', securityName: 'Sanima Hydropower Limited', activeStatus: 'A' },
            
            // Manufacturing & Others
            { id: 219, symbol: 'UNL', securityName: 'Unilever Nepal Limited', activeStatus: 'A' },
            { id: 10050, symbol: 'CGH', securityName: 'Chandragiri Hills Limited', activeStatus: 'A' },
            { id: 10051, symbol: 'OHL', securityName: 'Oriental Hotel Limited', activeStatus: 'A' },
            
            // Microfinance
            { id: 2790, symbol: 'ACLBSL', securityName: 'Aarambha Chautari Laghubitta Bittiya Sanstha Limited', activeStatus: 'A' },
            { id: 2792, symbol: 'ALBSL', securityName: 'Asha Laghubitta Bittiya Sanstha Ltd', activeStatus: 'A' },
            { id: 10070, symbol: 'CBBL', securityName: 'Civil Bank Limited', activeStatus: 'A' },
            { id: 10071, symbol: 'DDBL', securityName: 'Deprosc Development Bank Limited', activeStatus: 'A' }
        ];
        
        console.log(`Loaded ${this.companiesList.length} fallback companies`);
        
        // Create stock database with fallback data
        this.stockDatabase = {};
        this.companiesList.forEach(company => {
            this.stockDatabase[company.symbol] = {
                id: company.id,
                companyName: company.securityName,
                symbol: company.symbol,
                sector: this.getSectorFromSymbol(company.symbol),
                currentPrice: Math.random() * 1000 + 200, // Random price for fallback
                change: (Math.random() - 0.5) * 50,
                changePercent: (Math.random() - 0.5) * 10,
                activeStatus: company.activeStatus
            };
        });
        
        console.log(`✅ Created fallback database with ${Object.keys(this.stockDatabase).length} companies`);
        console.log('🔍 Available companies:', this.companiesList.map(c => c.symbol).sort().join(', '));
        
        this.updateStockDropdowns();
    }

    loadInitialData() {
        // Stock database is now loaded from API in loadCompaniesFromAPI()
        // If API fails, fallback data is loaded in loadFallbackData()
        
        // Try to fetch real prices first, fallback to mock if needed
        this.fetchRealPricesFromAPI();

        // Initialize empty holdings - user will add their own
        // No sample data to avoid confusion with real portfolio

        // Initialize empty watchlist - user will add their own
        // No sample data to avoid confusion with real watchlist
    }

    async fetchRealPricesFromAPI() {
        if (this.isUpdatingPrices) {
            console.log('Price update already in progress, skipping...');
            return;
        }
        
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
            
            // Update prices in our database
            let updatedCount = 0;
            let processedCount = 0;
            
            priceData.forEach(stock => {
                processedCount++;
                
                // Handle different symbol field names from various APIs
                const symbol = stock.symbol || stock.stockSymbol || stock.securityName || stock.companyCode;
                
                if (symbol && this.stockDatabase[symbol]) {
                    const oldPrice = this.stockDatabase[symbol].currentPrice || 0;
                    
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
                    
                    // If no real price data, generate mock data to keep UI functional
                    if (newPrice <= 0) {
                        const sector = this.stockDatabase[symbol].sector || 'Other';
                        let basePrice = 500;
                        
                        // Sector-based mock pricing
                        if (sector === 'Banking') basePrice = Math.random() * 800 + 400;
                        else if (sector === 'Hydropower') basePrice = Math.random() * 600 + 300;
                        else if (sector === 'Insurance') basePrice = Math.random() * 400 + 500;
                        else if (symbol === 'UNL') basePrice = Math.random() * 5000 + 15000;
                        else basePrice = Math.random() * 500 + 200;
                        
                        const mockChange = (Math.random() - 0.5) * 40;
                        const mockChangePercent = basePrice > 0 ? (mockChange / basePrice) * 100 : 0;
                        
                        this.stockDatabase[symbol].currentPrice = Math.round(basePrice * 100) / 100;
                        this.stockDatabase[symbol].change = Math.round(mockChange * 100) / 100;
                        this.stockDatabase[symbol].changePercent = Math.round(mockChangePercent * 100) / 100;
                        updatedCount++;
                        
                        if (processedCount <= 3) { // Only log first few mock updates
                            console.log(`🎲 ${symbol}: Generated mock price ${this.stockDatabase[symbol].currentPrice.toFixed(2)}`);
                        }
                    } else {
                        // Use real data
                        this.stockDatabase[symbol].currentPrice = newPrice;
                        this.stockDatabase[symbol].change = change;
                        this.stockDatabase[symbol].changePercent = changePercent;
                        this.stockDatabase[symbol].volume = stock.volume || stock.totalTradeQuantity || 0;
                        this.stockDatabase[symbol].turnover = stock.turnover || stock.totalTradedValue || 0;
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
            
            this.lastPriceUpdate = new Date();
            console.log(`✅ Updated prices for ${updatedCount} stocks at ${this.lastPriceUpdate.toLocaleTimeString()}`);
            
            // Update UI components that show prices
            this.updateDashboard();
            this.renderHoldings();
            this.renderWatchlist();
            this.renderAnalytics();
            this.updatePriceIndicator('success');
            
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
            
            // Always generate fresh mock data when real APIs fail
            this.loadMockPriceData();
            
            // Update UI components
            this.updateDashboard();
            this.renderHoldings();
            this.renderWatchlist();
            this.renderAnalytics();
            
            this.updatePriceIndicator('error');
            
            // Suggest solutions to user
            console.log('💡 Troubleshooting suggestions:');
            console.log('  • Run debugNEPSE.testPriceAPI() to test all endpoints');
            console.log('  • Try using a different browser');
            console.log('  • Check your internet connection');
            console.log('  • Use HTTPS live server instead of HTTP');
            
        } finally {
            this.isUpdatingPrices = false;
        }
    }
    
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
    
    loadMockPriceData() {
        // Fallback mock price data when real API fails
        console.log('📊 Loading realistic mock price data for demo...');
        console.warn('⚠️  IMPORTANT: This is SIMULATED data for demo purposes only!');
        
        // Add visual indicator for mock data
        this.showMockDataWarning();
        
        Object.keys(this.stockDatabase).forEach(symbol => {
            if (this.stockDatabase[symbol]) {
                // Generate realistic mock prices based on sector if no real price exists
                if (!this.stockDatabase[symbol].currentPrice || this.stockDatabase[symbol].currentPrice === 0) {
                    const sector = this.stockDatabase[symbol].sector;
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
                    
                    this.stockDatabase[symbol].currentPrice = Math.round(basePrice * 100) / 100;
                    this.stockDatabase[symbol].change = Math.round(change * 100) / 100;
                    this.stockDatabase[symbol].changePercent = Math.round(changePercent * 100) / 100;
                }
            }
        });
        
        console.log('📊 Mock price data loaded for', Object.keys(this.stockDatabase).length, 'stocks');
    }
    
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
    
    startPriceUpdates() {
        console.log('🚀 Starting periodic price updates...');
        
        // Initial price fetch happens in loadInitialData()
        
        // Start the countdown timer
        this.startCountdownTimer();
        
        // Update market status immediately and then every minute
        this.updateMarketStatus();
        setInterval(() => this.updateMarketStatus(), 60000);
        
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
    
    stopPriceUpdates() {
        if (this.priceUpdateInterval) {
            clearInterval(this.priceUpdateInterval);
            this.priceUpdateInterval = null;
            console.log('🛑 Periodic price updates stopped');
        }
        
        this.stopCountdownTimer();
    }
    
    manualPriceUpdate() {
        console.log('🔄 Manual price update requested');
        this.resetCountdownTimer();
        this.fetchRealPricesFromAPI();
    }
    
    getPriceUpdateStatus() {
        return {
            isActive: !!this.priceUpdateInterval,
            lastUpdate: this.lastPriceUpdate,
            frequency: this.updateFrequency,
            isUpdating: this.isUpdatingPrices,
            nextUpdate: this.lastPriceUpdate ? 
                new Date(this.lastPriceUpdate.getTime() + this.updateFrequency) : null
        };
    }
    
    updatePriceIndicator(status) {
        const indicator = document.getElementById('price-update-indicator');
        const timeElement = document.getElementById('last-update-time');
        
        if (!indicator || !timeElement) return;
        
        // Remove all status classes
        indicator.classList.remove('updating', 'success', 'error');
        
        switch (status) {
            case 'updating':
                indicator.classList.add('updating');
                timeElement.textContent = 'Updating...';
                break;
            case 'success':
                indicator.classList.add('success');
                timeElement.textContent = this.lastPriceUpdate ? 
                    this.lastPriceUpdate.toLocaleTimeString() : 'Updated';
                break;
            case 'error':
                indicator.classList.add('error');
                timeElement.textContent = 'Failed';
                break;
            default:
                timeElement.textContent = 'Never';
        }
    }
    
    getMarketStatus() {
        const now = new Date();
        const nepaliTime = new Date(now.getTime() + (5.75 * 60 * 60 * 1000)); // Nepal is UTC+5:45
        
        const day = nepaliTime.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
        const hour = nepaliTime.getHours();
        const minute = nepaliTime.getMinutes();
        const time = hour * 100 + minute; // Convert to HHMM format
        
        // NEPSE trading hours: Sunday to Thursday, 11:00 AM to 3:00 PM (Nepal Time)
        const isWeekday = day >= 0 && day <= 4; // Sunday (0) to Thursday (4)
        const isMarketHours = time >= 1100 && time <= 1500; // 11:00 AM to 3:00 PM
        
        if (isWeekday && isMarketHours) {
            return {
                status: 'open',
                text: 'Market Open',
                className: 'market-open'
            };
        } else if (isWeekday) {
            if (time < 1100) {
                return {
                    status: 'closed',
                    text: 'Pre-Market',
                    className: 'market-closed'
                };
            } else {
                return {
                    status: 'closed',
                    text: 'After Hours',
                    className: 'market-closed'
                };
            }
        } else {
            return {
                status: 'closed',
                text: 'Weekend',
                className: 'market-closed'
            };
        }
    }
    
    updateMarketStatus() {
        const marketInfo = this.getMarketStatus();
        const indicator = document.getElementById('market-status-indicator');
        const text = document.getElementById('market-status-text');
        
        if (indicator && text) {
            // Remove all market status classes
            indicator.classList.remove('market-open', 'market-closed', 'market-unknown');
            indicator.classList.add(marketInfo.className);
            text.textContent = marketInfo.text;
        }
    }
    
    startCountdownTimer() {
        // Reset countdown to full interval
        this.countdownSeconds = Math.floor(this.updateFrequency / 1000);
        
        // Clear existing timer
        if (this.countdownTimer) {
            clearInterval(this.countdownTimer);
        }
        
        // Update countdown every second
        this.countdownTimer = setInterval(() => {
            const timerElement = document.getElementById('countdown-timer');
            
            if (document.visibilityState === 'visible') {
                this.countdownSeconds--;
                
                if (this.countdownSeconds <= 0) {
                    this.countdownSeconds = Math.floor(this.updateFrequency / 1000);
                }
                
                if (timerElement) {
                    const minutes = Math.floor(this.countdownSeconds / 60);
                    const seconds = this.countdownSeconds % 60;
                    timerElement.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
                    timerElement.classList.remove('paused');
                }
            } else {
                // Show paused state when tab is hidden
                if (timerElement) {
                    timerElement.textContent = 'Paused';
                    timerElement.classList.add('paused');
                }
            }
        }, 1000);
    }
    
    stopCountdownTimer() {
        if (this.countdownTimer) {
            clearInterval(this.countdownTimer);
            this.countdownTimer = null;
        }
        
        const timerElement = document.getElementById('countdown-timer');
        if (timerElement) {
            timerElement.textContent = '--';
            timerElement.classList.remove('paused');
        }
    }
    
    resetCountdownTimer() {
        this.countdownSeconds = Math.floor(this.updateFrequency / 1000);
    }

    showLoadingState() {
        // Show loading indicator in searchable dropdowns
        const stockSymbolInput = document.getElementById('stock-symbol-input');
        const watchlistSymbolInput = document.getElementById('watchlist-symbol-input');
        const stockDropdown = document.getElementById('stock-symbol-dropdown');
        const watchlistDropdown = document.getElementById('watchlist-symbol-dropdown');
        
        if (stockSymbolInput) {
            stockSymbolInput.placeholder = 'Loading companies...';
            stockSymbolInput.disabled = true;
        }
        
        if (watchlistSymbolInput) {
            watchlistSymbolInput.placeholder = 'Loading companies...';
            watchlistSymbolInput.disabled = true;
        }

        if (stockDropdown) {
            stockDropdown.innerHTML = '<div class="dropdown-loading">Loading companies...</div>';
        }

        if (watchlistDropdown) {
            watchlistDropdown.innerHTML = '<div class="dropdown-loading">Loading companies...</div>';
        }
    }

    hideLoadingState() {
        // Re-enable searchable dropdowns
        const stockSymbolInput = document.getElementById('stock-symbol-input');
        const watchlistSymbolInput = document.getElementById('watchlist-symbol-input');
        
        if (stockSymbolInput) {
            stockSymbolInput.placeholder = 'Search stocks...';
            stockSymbolInput.disabled = false;
        }
        
        if (watchlistSymbolInput) {
            watchlistSymbolInput.placeholder = 'Search stocks...';
            watchlistSymbolInput.disabled = false;
        }
    }

    showApiError(message) {
        console.error('API Error:', message);
        
        // Show error in dropdown
        const stockDropdown = document.getElementById('stock-symbol-dropdown');
        const watchlistDropdown = document.getElementById('watchlist-symbol-dropdown');
        
        const errorHtml = '<div class="dropdown-empty" style="color: var(--color-error);">Using offline data - API unavailable</div>';
        
        if (stockDropdown) {
            stockDropdown.innerHTML = errorHtml;
        }
        
        if (watchlistDropdown) {
            watchlistDropdown.innerHTML = errorHtml;
        }
        
        // Update input placeholders to indicate offline mode
        const stockSymbolInput = document.getElementById('stock-symbol-input');
        const watchlistSymbolInput = document.getElementById('watchlist-symbol-input');
        
        if (stockSymbolInput) {
            stockSymbolInput.placeholder = 'Search stocks (offline mode)...';
        }
        
        if (watchlistSymbolInput) {
            watchlistSymbolInput.placeholder = 'Search stocks (offline mode)...';
        }
    }

    bindEvents() {
        // Tab switching - use event delegation to ensure it works
        const navTabs = document.querySelector('.nav-tabs');
        if (navTabs) {
            navTabs.addEventListener('click', (e) => {
                if (e.target.classList.contains('nav-tab')) {
                    e.preventDefault();
                    e.stopPropagation();
                    const tabName = e.target.getAttribute('data-tab');
                    if (tabName) {
                        this.switchTab(tabName);
                    }
                }
            });
        }

        // Modal events
        this.bindModalEvents();
        
        // Calculator events
        this.bindCalculatorEvents();
    }

    bindModalEvents() {
        // Add holding modal
        const addHoldingBtn = document.getElementById('add-holding-btn');
        if (addHoldingBtn) {
            addHoldingBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.openHoldingModal();
            });
        }

        const closeModalBtn = document.getElementById('close-modal');
        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeHoldingModal();
            });
        }

        const cancelModalBtn = document.getElementById('cancel-modal');
        if (cancelModalBtn) {
            cancelModalBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeHoldingModal();
            });
        }

        const holdingForm = document.getElementById('holding-form');
        if (holdingForm) {
            holdingForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveHolding();
            });
        }

        // Stock symbol change event is now handled in initializeSearchableDropdown

        // Watchlist modal events
        const addWatchlistBtn = document.getElementById('add-watchlist-btn');
        if (addWatchlistBtn) {
            addWatchlistBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.openWatchlistModal();
            });
        }

        const closeWatchlistModalBtn = document.getElementById('close-watchlist-modal');
        if (closeWatchlistModalBtn) {
            closeWatchlistModalBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeWatchlistModal();
            });
        }

        const cancelWatchlistModalBtn = document.getElementById('cancel-watchlist-modal');
        if (cancelWatchlistModalBtn) {
            cancelWatchlistModalBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeWatchlistModal();
            });
        }

        const watchlistForm = document.getElementById('watchlist-form');
        if (watchlistForm) {
            watchlistForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveWatchlistItem();
            });
        }

        // Close modal on outside click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.add('hidden');
                }
            });
        });
    }

    bindCalculatorEvents() {
        const calculatePositionBtn = document.getElementById('calculate-position');
        if (calculatePositionBtn) {
            calculatePositionBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.calculatePosition();
            });
        }

        const calculateRRBtn = document.getElementById('calculate-rr');
        if (calculateRRBtn) {
            calculateRRBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.calculateRiskReward();
            });
        }
    }

    initializeTabs() {
        // Set initial tab to overview
        this.switchTab('overview');
    }

    switchTab(tabName) {
        console.log('Switching to tab:', tabName); // Debug log
        
        // Update tab buttons
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        const activeTab = document.querySelector(`[data-tab="${tabName}"]`);
        if (activeTab) {
            activeTab.classList.add('active');
        }

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        const activeContent = document.getElementById(`${tabName}-tab`);
        if (activeContent) {
            activeContent.classList.add('active');
            console.log('Activated tab content:', activeContent.id); // Debug log
        } else {
            console.error('Tab content not found:', `${tabName}-tab`); // Debug log
        }

        // Refresh data based on active tab
        setTimeout(() => {
            if (tabName === 'overview') {
                this.updateDashboard();
                this.renderCharts();
            } else if (tabName === 'holdings') {
                this.renderHoldings();
            } else if (tabName === 'watchlist') {
                this.renderWatchlist();
            } else if (tabName === 'analytics') {
                this.renderAnalytics();
            }
        }, 50);
    }

    formatCurrency(amount) {
        return `NPR ${new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount)}`;
    }

    formatNumber(number) {
        return new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(number);
    }

    formatPercent(percent) {
        const sign = percent >= 0 ? '+' : '';
        return `${sign}${this.formatNumber(percent)}%`;
    }

    getCurrentPrice(symbol) {
        const stock = this.stockDatabase[symbol];
        return stock ? stock.currentPrice : 0;
    }

    calculatePortfolioMetrics() {
        let totalValue = 0;
        let totalCost = 0;
        let holdingsCount = this.holdings.length;

        this.holdings.forEach(holding => {
            const currentPrice = this.getCurrentPrice(holding.symbol);
            const currentValue = holding.quantity * currentPrice;
            const costValue = holding.quantity * holding.buyPrice;
            totalValue += currentValue;
            totalCost += costValue;
        });

        const totalPnL = totalValue - totalCost;
        const totalReturn = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0;

        return {
            totalValue,
            totalCost,
            totalPnL,
            totalReturn,
            holdingsCount
        };
    }

    updateDashboard() {
        const metrics = this.calculatePortfolioMetrics();

        const totalValueEl = document.getElementById('total-value');
        if (totalValueEl) {
            totalValueEl.textContent = this.formatCurrency(metrics.totalValue);
        }
        
        const pnlElement = document.getElementById('total-pnl');
        if (pnlElement) {
            pnlElement.textContent = this.formatCurrency(metrics.totalPnL);
            pnlElement.className = 'metric-value ' + (metrics.totalPnL >= 0 ? 'positive' : 'negative');
        }

        const returnElement = document.getElementById('total-return');
        if (returnElement) {
            returnElement.textContent = this.formatPercent(metrics.totalReturn);
            returnElement.className = 'metric-value ' + (metrics.totalReturn >= 0 ? 'positive' : 'negative');
        }

        const holdingsCountEl = document.getElementById('holdings-count');
        if (holdingsCountEl) {
            holdingsCountEl.textContent = metrics.holdingsCount;
        }
    }

    renderCharts() {
        this.renderSectorChart();
        this.renderPerformanceChart();
    }

    renderSectorChart() {
        const ctx = document.getElementById('sector-chart');
        if (!ctx) return;

        const sectorData = {};
        this.holdings.forEach(holding => {
            const stock = this.stockDatabase[holding.symbol];
            const sector = stock ? stock.sector : 'Others';
            const currentPrice = this.getCurrentPrice(holding.symbol);
            const value = holding.quantity * currentPrice;
            sectorData[sector] = (sectorData[sector] || 0) + value;
        });

        const chartColors = ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F', '#DB4545', '#D2BA4C', '#964325', '#944454', '#13343B'];

        if (this.charts.sectorChart) {
            this.charts.sectorChart.destroy();
        }

        this.charts.sectorChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(sectorData),
                datasets: [{
                    data: Object.values(sectorData),
                    backgroundColor: chartColors.slice(0, Object.keys(sectorData).length),
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${context.label}: NPR ${value.toLocaleString()} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    renderPerformanceChart() {
        const ctx = document.getElementById('performance-chart');
        if (!ctx) return;

        const performanceData = this.holdings.map(holding => {
            const currentPrice = this.getCurrentPrice(holding.symbol);
            const pnl = (currentPrice - holding.buyPrice) * holding.quantity;
            return {
                symbol: holding.symbol,
                pnl: pnl
            };
        });

        if (this.charts.performanceChart) {
            this.charts.performanceChart.destroy();
        }

        this.charts.performanceChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: performanceData.map(item => item.symbol),
                datasets: [{
                    label: 'P&L (NPR)',
                    data: performanceData.map(item => item.pnl),
                    backgroundColor: performanceData.map(item => item.pnl >= 0 ? '#1FB8CD' : '#B4413C'),
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `P&L: NPR ${context.parsed.y.toLocaleString()}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return 'NPR ' + value.toLocaleString();
                            }
                        }
                    }
                }
            }
        });
    }

    renderHoldings() {
        const tbody = document.getElementById('holdings-tbody');
        if (!tbody) return;
        
        tbody.innerHTML = '';

        this.holdings.forEach(holding => {
            const stock = this.stockDatabase[holding.symbol] || {};
            const currentPrice = this.getCurrentPrice(holding.symbol);
            const currentValue = holding.quantity * currentPrice;
            const costValue = holding.quantity * holding.buyPrice;
            const pnl = currentValue - costValue;
            const pnlPercent = costValue > 0 ? (pnl / costValue) * 100 : 0;

            const row = document.createElement('tr');
            row.innerHTML = `
                <td><span class="symbol">${holding.symbol}</span></td>
                <td>
                    <div class="company-name">${stock.companyName || holding.symbol}</div>
                </td>
                <td>${stock.sector || 'N/A'}</td>
                <td class="text-right">${holding.quantity.toLocaleString()}</td>
                <td class="text-right">${this.formatNumber(holding.buyPrice)}</td>
                <td class="text-right">${this.formatNumber(currentPrice)}</td>
                <td class="text-right font-bold">${this.formatNumber(currentValue)}</td>
                <td class="text-right ${pnl >= 0 ? 'positive' : 'negative'}">${this.formatNumber(pnl)}</td>
                <td class="text-right ${pnlPercent >= 0 ? 'positive' : 'negative'}">${this.formatPercent(pnlPercent)}</td>
                <td class="text-right">${holding.stopLoss ? this.formatNumber(holding.stopLoss) : '-'}</td>
                <td class="text-right">${holding.targetPrice ? this.formatNumber(holding.targetPrice) : '-'}</td>
                <td>
                    <button class="btn btn--sm btn--secondary action-btn" onclick="portfolioManager.editHolding('${holding.id}')">Edit</button>
                    <button class="btn btn--sm btn--outline action-btn" onclick="portfolioManager.deleteHolding('${holding.id}')">Delete</button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    renderWatchlist() {
        const grid = document.getElementById('watchlist-grid');
        if (!grid) return;
        
        grid.innerHTML = '';

        this.watchlist.forEach(item => {
            const stock = this.stockDatabase[item.symbol] || {};
            const card = document.createElement('div');
            card.className = 'watchlist-card';
            card.innerHTML = `
                <div class="watchlist-symbol">${item.symbol}</div>
                <div class="watchlist-company">${stock.companyName || item.symbol}</div>
                <div class="watchlist-price">${this.formatNumber(stock.currentPrice || 0)}</div>
                <div class="watchlist-change ${(stock.change || 0) >= 0 ? 'positive' : 'negative'}">
                    ${this.formatPercent(stock.changePercent || 0)} (${this.formatNumber(stock.change || 0)})
                </div>
                <div class="watchlist-meta">
                    <span class="watchlist-sector">${stock.sector || 'N/A'}</span>
                    <button class="btn btn--sm btn--primary" onclick="portfolioManager.addToPortfolio('${item.symbol}')">Add to Portfolio</button>
                    <button class="btn btn--sm btn--outline" onclick="portfolioManager.removeFromWatchlist('${item.symbol}')">Remove</button>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    renderAnalytics() {
        this.renderPortfolioSummary();
        this.renderTopPerformers();
        this.renderRiskAnalysis();
        this.renderSectorPerformanceChart();
    }

    renderPortfolioSummary() {
        const summaryDiv = document.getElementById('portfolio-summary');
        if (!summaryDiv) return;
        
        const metrics = this.calculatePortfolioMetrics();
        
        const sectorAllocation = {};
        this.holdings.forEach(holding => {
            const stock = this.stockDatabase[holding.symbol];
            const sector = stock ? stock.sector : 'Others';
            const currentPrice = this.getCurrentPrice(holding.symbol);
            const value = holding.quantity * currentPrice;
            sectorAllocation[sector] = (sectorAllocation[sector] || 0) + value;
        });

        const largestSector = Object.keys(sectorAllocation).length > 0 ? 
            Object.keys(sectorAllocation).reduce((a, b) => 
                sectorAllocation[a] > sectorAllocation[b] ? a : b
            ) : 'N/A';

        const largestSectorPercent = metrics.totalValue > 0 ? 
            (sectorAllocation[largestSector] / metrics.totalValue * 100) : 0;

        summaryDiv.innerHTML = `
            <div class="summary-item">
                <span class="summary-label">Total Investment</span>
                <span class="summary-value">${this.formatCurrency(metrics.totalCost)}</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Current Value</span>
                <span class="summary-value">${this.formatCurrency(metrics.totalValue)}</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Largest Sector</span>
                <span class="summary-value">${largestSector} (${this.formatPercent(largestSectorPercent)})</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Holdings</span>
                <span class="summary-value">${metrics.holdingsCount} stocks</span>
            </div>
        `;
    }

    renderTopPerformers() {
        const performersDiv = document.getElementById('top-performers');
        if (!performersDiv) return;
        
        const performers = this.holdings.map(holding => {
            const currentPrice = this.getCurrentPrice(holding.symbol);
            const pnl = (currentPrice - holding.buyPrice) * holding.quantity;
            const pnlPercent = holding.buyPrice > 0 ? ((currentPrice - holding.buyPrice) / holding.buyPrice) * 100 : 0;
            return {
                symbol: holding.symbol,
                pnl,
                pnlPercent
            };
        }).sort((a, b) => b.pnlPercent - a.pnlPercent);

        performersDiv.innerHTML = '';
        performers.slice(0, 5).forEach(performer => {
            const item = document.createElement('div');
            item.className = 'performer-item';
            item.innerHTML = `
                <span class="performer-symbol">${performer.symbol}</span>
                <span class="performer-change ${performer.pnlPercent >= 0 ? 'positive' : 'negative'}">
                    ${this.formatPercent(performer.pnlPercent)}
                </span>
            `;
            performersDiv.appendChild(item);
        });
    }

    renderRiskAnalysis() {
        const riskDiv = document.getElementById('risk-analysis');
        if (!riskDiv) return;
        
        const metrics = this.calculatePortfolioMetrics();
        
        // Calculate risk metrics
        const sectorConcentration = {};
        let maxSectorExposure = 0;
        let maxSector = '';

        this.holdings.forEach(holding => {
            const stock = this.stockDatabase[holding.symbol];
            const sector = stock ? stock.sector : 'Others';
            const currentPrice = this.getCurrentPrice(holding.symbol);
            const value = holding.quantity * currentPrice;
            sectorConcentration[sector] = (sectorConcentration[sector] || 0) + value;
            
            if (sectorConcentration[sector] > maxSectorExposure) {
                maxSectorExposure = sectorConcentration[sector];
                maxSector = sector;
            }
        });

        const maxSectorPercent = metrics.totalValue > 0 ? (maxSectorExposure / metrics.totalValue * 100) : 0;
        
        // Calculate stop loss coverage
        const holdingsWithStopLoss = this.holdings.filter(h => h.stopLoss && h.stopLoss > 0).length;
        const stopLossCoverage = this.holdings.length > 0 ? (holdingsWithStopLoss / this.holdings.length * 100) : 0;

        riskDiv.innerHTML = `
            <div class="risk-item">
                <span class="risk-label">Max Sector Exposure</span>
                <span class="risk-value ${maxSectorPercent > 50 ? 'text-warning' : 'text-success'}">${maxSector} (${this.formatPercent(maxSectorPercent)})</span>
            </div>
            <div class="risk-item">
                <span class="risk-label">Stop Loss Coverage</span>
                <span class="risk-value ${stopLossCoverage < 50 ? 'text-warning' : 'text-success'}">${this.formatPercent(stopLossCoverage)}</span>
            </div>
            <div class="risk-item">
                <span class="risk-label">Diversification</span>
                <span class="risk-value">${Object.keys(sectorConcentration).length} sectors</span>
            </div>
        `;
    }

    renderSectorPerformanceChart() {
        const ctx = document.getElementById('sector-performance-chart');
        if (!ctx) return;

        const sectorPerformance = {};
        this.holdings.forEach(holding => {
            const stock = this.stockDatabase[holding.symbol];
            const sector = stock ? stock.sector : 'Others';
            const currentPrice = this.getCurrentPrice(holding.symbol);
            const pnl = (currentPrice - holding.buyPrice) * holding.quantity;
            sectorPerformance[sector] = (sectorPerformance[sector] || 0) + pnl;
        });

        if (this.charts.sectorPerformanceChart) {
            this.charts.sectorPerformanceChart.destroy();
        }

        this.charts.sectorPerformanceChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: Object.keys(sectorPerformance),
                datasets: [{
                    label: 'Sector P&L (NPR)',
                    data: Object.values(sectorPerformance),
                    backgroundColor: Object.values(sectorPerformance).map(val => val >= 0 ? '#1FB8CD' : '#B4413C'),
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return 'NPR ' + value.toLocaleString();
                            }
                        }
                    }
                }
            }
        });
    }

    openHoldingModal(holdingId = null) {
        const modal = document.getElementById('holding-modal');
        const form = document.getElementById('holding-form');
        const title = document.getElementById('modal-title');

        if (holdingId) {
            const holding = this.holdings.find(h => h.id === holdingId);
            if (holding) {
                title.textContent = 'Edit Holding';
                
                // Update searchable dropdown
                const stockInput = document.getElementById('stock-symbol-input');
                const stockHidden = document.getElementById('stock-symbol');
                if (stockInput && stockHidden && this.stockDatabase[holding.symbol]) {
                    const company = this.stockDatabase[holding.symbol];
                    stockInput.value = `${holding.symbol} - ${company.companyName}`;
                    stockHidden.value = holding.symbol;
                }
                
                document.getElementById('quantity').value = holding.quantity;
                document.getElementById('buy-price').value = holding.buyPrice;
                document.getElementById('current-price').value = this.getCurrentPrice(holding.symbol);
                document.getElementById('stop-loss').value = holding.stopLoss || '';
                document.getElementById('target-price').value = holding.targetPrice || '';
                document.getElementById('notes').value = holding.notes || '';
                this.currentEditingId = holdingId;
            }
        } else {
            title.textContent = 'Add New Holding';
            form.reset();
            
            // Clear searchable dropdown
            const stockInput = document.getElementById('stock-symbol-input');
            const stockHidden = document.getElementById('stock-symbol');
            if (stockInput) stockInput.value = '';
            if (stockHidden) stockHidden.value = '';
            
            this.currentEditingId = null;
        }

        modal.classList.remove('hidden');
        
        // Reinitialize dropdown after modal is shown
        setTimeout(() => {
            this.ensureDropdownInitialized('stock-symbol');
        }, 150);
    }

    closeHoldingModal() {
        const modal = document.getElementById('holding-modal');
        if (modal) {
            modal.classList.add('hidden');
        }
        this.currentEditingId = null;
    }

    saveHolding() {
        const holdingData = {
            symbol: document.getElementById('stock-symbol').value,
            quantity: parseInt(document.getElementById('quantity').value),
            buyPrice: parseFloat(document.getElementById('buy-price').value),
            stopLoss: parseFloat(document.getElementById('stop-loss').value) || null,
            targetPrice: parseFloat(document.getElementById('target-price').value) || null,
            notes: document.getElementById('notes').value
        };

        if (!holdingData.symbol || !holdingData.quantity || !holdingData.buyPrice) {
            alert('Please fill all required fields');
            return;
        }

        if (this.currentEditingId) {
            // Edit existing holding
            const index = this.holdings.findIndex(h => h.id === this.currentEditingId);
            if (index !== -1) {
                this.holdings[index] = { ...this.holdings[index], ...holdingData };
            }
        } else {
            // Add new holding
            const newHolding = {
                id: 'holding_' + Date.now(),
                dateAdded: new Date().toISOString().split('T')[0],
                ...holdingData
            };
            this.holdings.push(newHolding);
        }

        this.closeHoldingModal();
        this.updateDashboard();
        this.renderHoldings();
        this.renderAnalytics();
    }

    editHolding(holdingId) {
        this.openHoldingModal(holdingId);
    }

    deleteHolding(holdingId) {
        if (confirm('Are you sure you want to delete this holding?')) {
            this.holdings = this.holdings.filter(h => h.id !== holdingId);
            this.updateDashboard();
            this.renderHoldings();
            this.renderAnalytics();
        }
    }

    addToPortfolio(symbol) {
        const stock = this.stockDatabase[symbol];
        if (stock) {
            // Set up the modal with pre-filled data
            const stockInput = document.getElementById('stock-symbol-input');
            const stockHidden = document.getElementById('stock-symbol');
            
            if (stockInput && stockHidden) {
                stockInput.value = `${symbol} - ${stock.companyName}`;
                stockHidden.value = symbol;
            }
            
            document.getElementById('current-price').value = stock.currentPrice;
            document.getElementById('buy-price').value = stock.currentPrice;
            this.openHoldingModal();
        }
    }

    openWatchlistModal() {
        const modal = document.getElementById('watchlist-modal');
        if (modal) {
            modal.classList.remove('hidden');
            
            // Reinitialize dropdown after modal is shown
            setTimeout(() => {
                this.ensureDropdownInitialized('watchlist-symbol');
            }, 150);
        }
    }

    closeWatchlistModal() {
        const modal = document.getElementById('watchlist-modal');
        if (modal) {
            modal.classList.add('hidden');
        }
    }

    saveWatchlistItem() {
        const symbol = document.getElementById('watchlist-symbol').value;
        const stock = this.stockDatabase[symbol];
        
        if (symbol && stock && !this.watchlist.find(item => item.symbol === symbol)) {
            this.watchlist.push({ symbol: symbol });
            this.renderWatchlist();
            
            // Clear the form
            const watchlistInput = document.getElementById('watchlist-symbol-input');
            const watchlistHidden = document.getElementById('watchlist-symbol');
            if (watchlistInput) watchlistInput.value = '';
            if (watchlistHidden) watchlistHidden.value = '';
        }
        
        this.closeWatchlistModal();
    }

    removeFromWatchlist(symbol) {
        this.watchlist = this.watchlist.filter(item => item.symbol !== symbol);
        this.renderWatchlist();
    }

    calculatePosition() {
        const portfolioValue = parseFloat(document.getElementById('portfolio-value').value);
        const riskPercent = parseFloat(document.getElementById('risk-percent').value);
        const entryPrice = parseFloat(document.getElementById('entry-price').value);
        const stopLoss = parseFloat(document.getElementById('stop-loss-calc').value);

        const resultDiv = document.getElementById('position-result');
        
        if (!portfolioValue || !riskPercent || !entryPrice || !stopLoss) {
            resultDiv.innerHTML = '<div class="text-error">Please fill all fields</div>';
            return;
        }

        if (entryPrice <= stopLoss) {
            resultDiv.innerHTML = '<div class="text-error">Entry price must be higher than stop loss</div>';
            return;
        }

        const riskAmount = (portfolioValue * riskPercent) / 100;
        const riskPerShare = entryPrice - stopLoss;
        const position = Math.floor(riskAmount / riskPerShare);
        const totalCost = position * entryPrice;

        resultDiv.innerHTML = `
            <strong>Position Size Calculation:</strong><br>
            Risk Amount: ${this.formatCurrency(riskAmount)}<br>
            Risk per Share: ${this.formatCurrency(riskPerShare)}<br>
            <strong>Recommended Position: ${position} shares</strong><br>
            Total Cost: ${this.formatCurrency(totalCost)}<br>
            Portfolio Allocation: ${((totalCost / portfolioValue) * 100).toFixed(2)}%
        `;
    }

    calculateRiskReward() {
        const entryPrice = parseFloat(document.getElementById('rr-entry').value);
        const stopLoss = parseFloat(document.getElementById('rr-stop').value);
        const targetPrice = parseFloat(document.getElementById('rr-target').value);

        const resultDiv = document.getElementById('rr-result');
        
        if (!entryPrice || !stopLoss || !targetPrice) {
            resultDiv.innerHTML = '<div class="text-error">Please fill all fields</div>';
            return;
        }

        if (entryPrice <= stopLoss) {
            resultDiv.innerHTML = '<div class="text-error">Entry price must be higher than stop loss</div>';
            return;
        }

        if (targetPrice <= entryPrice) {
            resultDiv.innerHTML = '<div class="text-error">Target price must be higher than entry price</div>';
            return;
        }

        const risk = entryPrice - stopLoss;
        const reward = targetPrice - entryPrice;
        const riskRewardRatio = reward / risk;

        resultDiv.innerHTML = `
            <strong>Risk/Reward Analysis:</strong><br>
            Risk: ${this.formatCurrency(risk)} per share<br>
            Reward: ${this.formatCurrency(reward)} per share<br>
            <strong>Risk:Reward Ratio = 1:${riskRewardRatio.toFixed(2)}</strong><br>
            ${riskRewardRatio >= 2 ? '<span class="text-success">Good risk/reward ratio!</span>' : '<span class="text-warning">Consider better target or stop loss</span>'}
        `;
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.portfolioManager = new NEPSEPortfolioManager();
});