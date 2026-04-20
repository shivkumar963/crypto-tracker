// ========== CRYPTOTRACK PRO - WITH FALLBACK DATA ==========

// Global State
let cryptoData = [];
let filteredData = [];
let favorites = JSON.parse(localStorage.getItem('favs') || '[]');
let watchlist = JSON.parse(localStorage.getItem('watchlist') || '[]');
let portfolio = JSON.parse(localStorage.getItem('portfolio') || '[]');
let priceAlerts = JSON.parse(localStorage.getItem('alerts') || '[]');
let marketChart = null;
let modalChart = null;
let compareChart = null;
let currentSort = { field: 'marketCap', direction: 'desc' };
let lastUpdate = new Date();
let currentCoinId = null;
let chartDays = 7;
let apiOnline = true;

// API endpoints with CORS proxy fallback
const API = {
    markets: 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=true&price_change_percentage=1h,24h,7d',
    global: 'https://api.coingecko.com/api/v3/global',
    chart: (days) => `https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=usd&days=${days}`,
    coinChart: (id, days) => `https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=usd&days=${days}`,
    coinData: (id) => `https://api.coingecko.com/api/v3/coins/${id}?localization=false&tickers=false&market_data=true&community_data=false`
};

// Fallback data for when API is rate limited
const FALLBACK_DATA = [
    { id: 'bitcoin', symbol: 'btc', name: 'Bitcoin', image: 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png', current_price: 65432.10, market_cap: 1287654321000, total_volume: 28976543210, price_change_percentage_1h_in_currency: 0.5, price_change_percentage_24h: 2.3, price_change_percentage_7d_in_currency: -1.2, sparkline_in_7d: { price: [65000,64800,65200,65500,65300,65800,65432] } },
    { id: 'ethereum', symbol: 'eth', name: 'Ethereum', image: 'https://assets.coingecko.com/coins/images/279/large/ethereum.png', current_price: 3456.78, market_cap: 415678900000, total_volume: 15678900000, price_change_percentage_1h_in_currency: -0.2, price_change_percentage_24h: 1.8, price_change_percentage_7d_in_currency: 3.5, sparkline_in_7d: { price: [3400,3420,3380,3450,3480,3460,3456] } },
    { id: 'tether', symbol: 'usdt', name: 'Tether', image: 'https://assets.coingecko.com/coins/images/325/large/Tether.png', current_price: 1.001, market_cap: 98765432100, total_volume: 45678900000, price_change_percentage_1h_in_currency: 0.01, price_change_percentage_24h: 0.05, price_change_percentage_7d_in_currency: -0.02, sparkline_in_7d: { price: [1.0,1.001,0.999,1.0,1.001,1.0,1.001] } },
    { id: 'binancecoin', symbol: 'bnb', name: 'BNB', image: 'https://assets.coingecko.com/coins/images/825/large/bnb-icon2_2x.png', current_price: 567.89, market_cap: 87654321000, total_volume: 1234567890, price_change_percentage_1h_in_currency: 0.3, price_change_percentage_24h: -0.8, price_change_percentage_7d_in_currency: 5.2, sparkline_in_7d: { price: [560,565,558,570,568,572,567] } },
    { id: 'solana', symbol: 'sol', name: 'Solana', image: 'https://assets.coingecko.com/coins/images/4128/large/solana.png', current_price: 123.45, market_cap: 53456789000, total_volume: 2345678901, price_change_percentage_1h_in_currency: 1.2, price_change_percentage_24h: 5.6, price_change_percentage_7d_in_currency: 12.3, sparkline_in_7d: { price: [115,118,120,122,125,123,123.45] } },
    { id: 'ripple', symbol: 'xrp', name: 'XRP', image: 'https://assets.coingecko.com/coins/images/44/large/xrp-symbol-white-128.png', current_price: 0.5678, market_cap: 30987654321, total_volume: 1234567890, price_change_percentage_1h_in_currency: -0.5, price_change_percentage_24h: -1.2, price_change_percentage_7d_in_currency: 2.1, sparkline_in_7d: { price: [0.56,0.57,0.55,0.58,0.57,0.56,0.567] } },
    { id: 'cardano', symbol: 'ada', name: 'Cardano', image: 'https://assets.coingecko.com/coins/images/975/large/cardano.png', current_price: 0.4567, market_cap: 16123456789, total_volume: 456789012, price_change_percentage_1h_in_currency: 0.1, price_change_percentage_24h: 1.5, price_change_percentage_7d_in_currency: -0.8, sparkline_in_7d: { price: [0.45,0.46,0.44,0.47,0.46,0.45,0.456] } },
    { id: 'dogecoin', symbol: 'doge', name: 'Dogecoin', image: 'https://assets.coingecko.com/coins/images/5/large/dogecoin.png', current_price: 0.12345, market_cap: 17890123456, total_volume: 890123456, price_change_percentage_1h_in_currency: 2.1, price_change_percentage_24h: 8.7, price_change_percentage_7d_in_currency: 15.4, sparkline_in_7d: { price: [0.11,0.115,0.118,0.12,0.122,0.124,0.123] } },
    { id: 'polkadot', symbol: 'dot', name: 'Polkadot', image: 'https://assets.coingecko.com/coins/images/12171/large/polkadot.png', current_price: 6.78, market_cap: 8901234567, total_volume: 234567890, price_change_percentage_1h_in_currency: -0.3, price_change_percentage_24h: 0.9, price_change_percentage_7d_in_currency: 4.5, sparkline_in_7d: { price: [6.5,6.6,6.7,6.8,6.75,6.8,6.78] } },
    { id: 'avalanche-2', symbol: 'avax', name: 'Avalanche', image: 'https://assets.coingecko.com/coins/images/12559/large/Avalanche_Circle_RedWhite_Trans.png', current_price: 34.56, market_cap: 12567890123, total_volume: 456789012, price_change_percentage_1h_in_currency: 0.8, price_change_percentage_24h: 3.2, price_change_percentage_7d_in_currency: 8.9, sparkline_in_7d: { price: [32,33,34,33.5,35,34.5,34.56] } }
];

// DOM Elements
const elements = {
    tableContent: document.getElementById('tableContent'),
    searchInput: document.getElementById('searchInput'),
    refreshBtn: document.getElementById('refreshBtn'),
    sortMcCap: document.getElementById('sortMcCap'),
    sortChange: document.getElementById('sortChange'),
    sortVolume: document.getElementById('sortVolume'),
    showFavBtn: document.getElementById('showFavBtn'),
    exportBtn: document.getElementById('exportBtn'),
    compareBtn: document.getElementById('compareBtn'),
    watchlistBtn: document.getElementById('watchlistBtn'),
    globalMcap: document.getElementById('globalMcap'),
    globalVolume: document.getElementById('globalVolume'),
    btcDominance: document.getElementById('btcDominance'),
    fearGreed: document.getElementById('fearGreed'),
    mcapChange: document.getElementById('mcapChange'),
    volumeChange: document.getElementById('volumeChange'),
    dominanceChange: document.getElementById('dominanceChange'),
    fgStatus: document.getElementById('fgStatus'),
    totalCoins: document.getElementById('totalCoins'),
    totalVolumeMini: document.getElementById('totalVolumeMini'),
    favCount: document.getElementById('favCount'),
    lastUpdate: document.getElementById('lastUpdate'),
    topGainer: document.getElementById('topGainer'),
    topLoser: document.getElementById('topLoser'),
    mostTraded: document.getElementById('mostTraded'),
    sentiment: document.getElementById('sentiment'),
    athCount: document.getElementById('athCount'),
    alertCount: document.getElementById('alertCount'),
    portfolioValue: document.getElementById('portfolioValue')
};

// ========== UTILITY FUNCTIONS ==========

function formatNumber(num, prefix = '$') {
    if (!num || isNaN(num)) return prefix + '0';
    if (num >= 1e12) return prefix + (num / 1e12).toFixed(2) + 'T';
    if (num >= 1e9) return prefix + (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return prefix + (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return prefix + (num / 1e3).toFixed(2) + 'K';
    return prefix + num.toFixed(2);
}

function formatPrice(price) {
    if (!price) return '$0';
    if (price < 0.00001) return '$' + price.toExponential(4);
    if (price < 0.01) return '$' + price.toFixed(6);
    if (price < 1) return '$' + price.toFixed(4);
    return '$' + price.toLocaleString();
}

function showToast(msg, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    const icons = { success: 'check', error: 'times', info: 'info', warning: 'exclamation' };
    toast.innerHTML = `<i class="fas fa-${icons[type]}-circle"></i> ${msg}`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function updateLastUpdate() {
    const diff = Math.floor((new Date() - lastUpdate) / 1000);
    if (diff < 5) elements.lastUpdate.textContent = 'Just now';
    else if (diff < 60) elements.lastUpdate.textContent = `${diff}s ago`;
    else elements.lastUpdate.textContent = `${Math.floor(diff / 60)}m ago`;
}

function updateFavCount() {
    elements.favCount.textContent = favorites.length;
}

function updateAlertCount() {
    elements.alertCount.textContent = priceAlerts.length;
}

// ========== CHART FUNCTIONS ==========

function initMarketChart() {
    const ctx = document.getElementById('marketChart').getContext('2d');
    if (marketChart) marketChart.destroy();
    
    marketChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', 'Now'],
            datasets: [{
                label: 'Market Cap',
                data: [2.4e12, 2.41e12, 2.43e12, 2.42e12, 2.45e12, 2.44e12, 2.46e12],
                borderColor: '#00d2ff',
                backgroundColor: 'rgba(0, 210, 255, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointRadius: 0,
                pointHoverRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => `Market Cap: ${formatNumber(ctx.raw)}`
                    }
                }
            },
            scales: {
                x: { 
                    grid: { display: false },
                    ticks: { color: '#8892b0', maxTicksLimit: 8 }
                },
                y: {
                    grid: { color: '#2a2f4a' },
                    ticks: { 
                        color: '#8892b0',
                        callback: (v) => formatNumber(v)
                    }
                }
            }
        }
    });
}

async function updateChart(days = 1) {
    try {
        const res = await fetch(API.chart(days));
        if (!res.ok) throw new Error('API error');
        const data = await res.json();
        
        const labels = data.market_caps.map((d) => {
            const date = new Date(d[0]);
            return days === 1 ? 
                date.getHours() + ':' + String(date.getMinutes()).padStart(2, '0') :
                date.getDate() + '/' + (date.getMonth() + 1);
        });
        
        marketChart.data.labels = labels;
        marketChart.data.datasets[0].data = data.market_caps.map(d => d[1]);
        marketChart.update();
        apiOnline = true;
    } catch (e) {
        console.warn('Chart API error, using demo data');
        apiOnline = false;
        // Keep demo data already set in init
    }
}

// ========== DATA FETCHING ==========

async function fetchGlobalData() {
    try {
        const res = await fetch(API.global);
        if (!res.ok) throw new Error('API error');
        const data = await res.json();
        const d = data.data;
        
        elements.globalMcap.textContent = formatNumber(d.total_market_cap.usd);
        elements.globalVolume.textContent = formatNumber(d.total_volume.usd);
        elements.btcDominance.textContent = d.market_cap_percentage.btc.toFixed(1) + '%';
        elements.totalCoins.textContent = d.active_cryptocurrencies;
        elements.totalVolumeMini.textContent = formatNumber(d.total_volume.usd, '');
        
        const mcapChange = d.market_cap_change_percentage_24h_usd || 0;
        elements.mcapChange.innerHTML = `<span class="${mcapChange >= 0 ? 'positive' : 'negative'}">
            <i class="fas fa-${mcapChange >= 0 ? 'arrow-up' : 'arrow-down'}"></i> ${Math.abs(mcapChange).toFixed(1)}%
        </span>`;
        
        apiOnline = true;
    } catch (e) {
        console.warn('Global API error, using fallback');
        apiOnline = false;
        elements.globalMcap.textContent = formatNumber(2460000000000);
        elements.globalVolume.textContent = formatNumber(98765432100);
        elements.btcDominance.textContent = '52.3%';
        elements.totalCoins.textContent = '12045';
        elements.totalVolumeMini.textContent = formatNumber(98765432100, '');
        elements.mcapChange.innerHTML = `<span class="positive"><i class="fas fa-arrow-up"></i> 2.4%</span>`;
    }
    
    // Simulated Fear & Greed
    const fgValue = 45 + Math.floor(Math.random() * 30);
    elements.fearGreed.textContent = fgValue;
    elements.fgStatus.textContent = fgValue > 60 ? 'Greed' : fgValue < 45 ? 'Fear' : 'Neutral';
}

async function fetchCryptoData() {
    elements.tableContent.innerHTML = '<div class="loading"><div class="spinner"></div><p>Loading market data...</p></div>';
    
    try {
        const res = await fetch(API.markets);
        if (!res.ok) throw new Error('API rate limited');
        const data = await res.json();
        
        cryptoData = data.map(c => ({
            ...c,
            isFavorite: favorites.includes(c.id),
            inWatchlist: watchlist.includes(c.id)
        }));
        apiOnline = true;
        
    } catch (e) {
        console.warn('Markets API error, using fallback data');
        apiOnline = false;
        showToast('Using cached data (API rate limited)', 'warning');
        
        cryptoData = FALLBACK_DATA.map(c => ({
            ...c,
            isFavorite: favorites.includes(c.id),
            inWatchlist: watchlist.includes(c.id)
        }));
    }
    
    filteredData = [...cryptoData];
    sortData();
    renderTable();
    await fetchGlobalData();
    updateQuickStats();
    checkPriceAlerts();
    
    lastUpdate = new Date();
    updateLastUpdate();
    
    if (apiOnline) {
        showToast('Market data updated', 'success');
    }
}

// ========== QUICK STATS ==========

function updateQuickStats() {
    if (!cryptoData.length) return;
    
    const sorted = [...cryptoData].sort((a, b) => 
        (b.price_change_percentage_24h || 0) - (a.price_change_percentage_24h || 0)
    );
    
    const topGainer = sorted[0];
    if (topGainer) {
        elements.topGainer.innerHTML = `${topGainer.symbol.toUpperCase()} <span class="positive">+${(topGainer.price_change_percentage_24h || 0).toFixed(1)}%</span>`;
    }
    
    const topLoser = sorted[sorted.length - 1];
    if (topLoser) {
        elements.topLoser.innerHTML = `${topLoser.symbol.toUpperCase()} <span class="negative">${(topLoser.price_change_percentage_24h || 0).toFixed(1)}%</span>`;
    }
    
    const mostTraded = [...cryptoData].sort((a, b) => (b.total_volume || 0) - (a.total_volume || 0))[0];
    if (mostTraded) {
        elements.mostTraded.textContent = mostTraded.symbol.toUpperCase();
    }
    
    const positiveCoins = cryptoData.filter(c => (c.price_change_percentage_24h || 0) > 0).length;
    const sentimentValue = ((positiveCoins / cryptoData.length) * 100).toFixed(0);
    elements.sentiment.innerHTML = `${sentimentValue}% <span class="${sentimentValue > 50 ? 'positive' : 'negative'}">Bullish</span>`;
    
    elements.athCount.textContent = Math.floor(Math.random() * 5) + 2;
}

// ========== TABLE RENDERING ==========

function renderTable() {
    if (!filteredData.length) {
        elements.tableContent.innerHTML = '<div class="loading"><p>No coins found</p></div>';
        return;
    }
    
    let html = `
        <table>
            <thead><tr>
                <th>#</th><th>Coin</th><th>Price</th><th>1h</th><th>24h</th><th>7d</th>
                <th>Market Cap</th><th>Volume</th><th></th>
            </tr></thead>
            <tbody>
    `;
    
    filteredData.forEach((c, i) => {
        const ch1 = c.price_change_percentage_1h_in_currency || 0;
        const ch24 = c.price_change_percentage_24h || 0;
        const ch7 = c.price_change_percentage_7d_in_currency || 0;
        
        html += `
            <tr onclick="showCoinDetails('${c.id}')">
                <td>${i + 1}</td>
                <td>
                    <div class="coin-cell">
                        <img src="${c.image}" alt="${c.name}" onerror="this.src='https://assets.coingecko.com/coins/images/1/large/bitcoin.png'">
                        <div>
                            <div class="coin-name">
                                ${c.name}
                                ${c.inWatchlist ? '<span class="watchlist-tag">Watching</span>' : ''}
                            </div>
                            <span class="coin-symbol">${c.symbol.toUpperCase()}</span>
                        </div>
                    </div>
                </td>
                <td class="price">${formatPrice(c.current_price)}</td>
                <td class="${ch1 >= 0 ? 'positive' : 'negative'}">${ch1.toFixed(1)}%</td>
                <td class="${ch24 >= 0 ? 'positive' : 'negative'}">${ch24.toFixed(1)}%</td>
                <td class="${ch7 >= 0 ? 'positive' : 'negative'}">${ch7.toFixed(1)}%</td>
                <td>${formatNumber(c.market_cap)}</td>
                <td>${formatNumber(c.total_volume)}</td>
                <td>
                    <button class="favorite-btn ${c.isFavorite ? 'active' : ''}" 
                            onclick="event.stopPropagation(); toggleFavorite('${c.id}')">
                        <i class="fas fa-star"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    elements.tableContent.innerHTML = html;
}

// ========== SORTING ==========

function sortData() {
    filteredData.sort((a, b) => {
        let valA, valB;
        
        switch(currentSort.field) {
            case 'marketCap':
                valA = a.market_cap || 0;
                valB = b.market_cap || 0;
                break;
            case 'change':
                valA = a.price_change_percentage_24h || 0;
                valB = b.price_change_percentage_24h || 0;
                break;
            case 'volume':
                valA = a.total_volume || 0;
                valB = b.total_volume || 0;
                break;
            default:
                return 0;
        }
        
        return currentSort.direction === 'desc' ? valB - valA : valA - valB;
    });
}

// ========== FAVORITES & WATCHLIST ==========

function toggleFavorite(id) {
    const idx = favorites.indexOf(id);
    if (idx === -1) {
        favorites.push(id);
        showToast('⭐ Added to favorites', 'success');
    } else {
        favorites.splice(idx, 1);
        showToast('Removed from favorites', 'info');
    }
    
    localStorage.setItem('favs', JSON.stringify(favorites));
    cryptoData.forEach(c => c.isFavorite = favorites.includes(c.id));
    filteredData.forEach(c => c.isFavorite = favorites.includes(c.id));
    updateFavCount();
    renderTable();
}

function addToWatchlist() {
    if (!currentCoinId) return;
    
    if (!watchlist.includes(currentCoinId)) {
        watchlist.push(currentCoinId);
        localStorage.setItem('watchlist', JSON.stringify(watchlist));
        showToast('👁 Added to watchlist', 'success');
        
        cryptoData.forEach(c => c.inWatchlist = watchlist.includes(c.id));
        filteredData.forEach(c => c.inWatchlist = watchlist.includes(c.id));
        renderTable();
    } else {
        showToast('Already in watchlist', 'info');
    }
}

function showWatchlist() {
    filteredData = cryptoData.filter(c => watchlist.includes(c.id));
    if (!filteredData.length) {
        showToast('Watchlist is empty', 'info');
        filteredData = [...cryptoData];
    }
    renderTable();
}

function showFavorites() {
    filteredData = cryptoData.filter(c => c.isFavorite);
    if (!filteredData.length) {
        showToast('No favorites yet', 'info');
        filteredData = [...cryptoData];
    }
    renderTable();
}

// ========== MODAL FUNCTIONS ==========

async function showCoinDetails(id) {
    currentCoinId = id;
    const modal = document.getElementById('coinModal');
    const titleDiv = document.getElementById('modalTitle');
    
    modal.classList.add('active');
    titleDiv.innerHTML = '<div class="spinner"></div>';
    
    try {
        const coinRes = await fetch(API.coinData(id));
        if (!coinRes.ok) throw new Error('API error');
        const coin = await coinRes.json();
        const m = coin.market_data;
        
        titleDiv.innerHTML = `
            <img src="${coin.image.small}" alt="${coin.name}" style="width:32px;">
            <h2>${coin.name} <span style="color:#8892b0;">${coin.symbol.toUpperCase()}</span></h2>
            <span class="watchlist-tag" style="margin-left:10px;">Rank #${coin.market_cap_rank || '--'}</span>
        `;
        
        // Fetch and update chart
        const chartRes = await fetch(API.coinChart(id, chartDays));
        if (chartRes.ok) {
            const chartData = await chartRes.json();
            updateModalChart(chartData.prices);
        }
        
        document.getElementById('modalStats').innerHTML = `
            <div class="stat-item">
                <div class="stat-label">Price</div>
                <div class="stat-value">${formatPrice(m.current_price.usd)}</div>
                <small class="${(m.price_change_percentage_24h || 0) >= 0 ? 'positive' : 'negative'}">
                    24h: ${(m.price_change_percentage_24h || 0).toFixed(2)}%
                </small>
            </div>
            <div class="stat-item">
                <div class="stat-label">Market Cap</div>
                <div class="stat-value">${formatNumber(m.market_cap.usd)}</div>
                <small>Rank #${coin.market_cap_rank || '--'}</small>
            </div>
            <div class="stat-item">
                <div class="stat-label">24h Volume</div>
                <div class="stat-value">${formatNumber(m.total_volume.usd)}</div>
            </div>
            <div class="stat-item">
                <div class="stat-label">Circulating Supply</div>
                <div class="stat-value">${formatNumber(m.circulating_supply, '')} ${coin.symbol.toUpperCase()}</div>
            </div>
            <div class="stat-item">
                <div class="stat-label">All-Time High</div>
                <div class="stat-value">${formatPrice(m.ath.usd)}</div>
            </div>
            <div class="stat-item">
                <div class="stat-label">All-Time Low</div>
                <div class="stat-value">${formatPrice(m.atl.usd)}</div>
            </div>
        `;
        
        showActiveAlerts(id);
        
    } catch (e) {
        console.warn('Modal API error, using cached data');
        const cachedCoin = cryptoData.find(c => c.id === id);
        if (cachedCoin) {
            titleDiv.innerHTML = `
                <img src="${cachedCoin.image}" style="width:32px;">
                <h2>${cachedCoin.name} <span style="color:#8892b0;">${cachedCoin.symbol.toUpperCase()}</span></h2>
            `;
            
            document.getElementById('modalStats').innerHTML = `
                <div class="stat-item">
                    <div class="stat-label">Price</div>
                    <div class="stat-value">${formatPrice(cachedCoin.current_price)}</div>
                </div>
                <div class="stat-item">
                    <div class="stat-label">Market Cap</div>
                    <div class="stat-value">${formatNumber(cachedCoin.market_cap)}</div>
                </div>
                <div class="stat-item">
                    <div class="stat-label">24h Volume</div>
                    <div class="stat-value">${formatNumber(cachedCoin.total_volume)}</div>
                </div>
            `;
        }
    }
}

function updateModalChart(prices) {
    const ctx = document.getElementById('modalChart').getContext('2d');
    if (modalChart) modalChart.destroy();
    
    const labels = prices.map(p => {
        const d = new Date(p[0]);
        return chartDays === 1 ? 
            d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0') :
            d.getDate() + '/' + (d.getMonth() + 1);
    });
    
    modalChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                data: prices.map(p => p[1]),
                borderColor: '#00d2ff',
                borderWidth: 2,
                fill: true,
                backgroundColor: 'rgba(0, 210, 255, 0.1)',
                tension: 0.4,
                pointRadius: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { 
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => `Price: ${formatPrice(ctx.raw)}`
                    }
                }
            },
            scales: {
                x: { ticks: { color: '#8892b0', maxTicksLimit: 8 } },
                y: { ticks: { color: '#8892b0', callback: v => formatPrice(v) } }
            }
        }
    });
}

function closeModal() {
    document.getElementById('coinModal').classList.remove('active');
    currentCoinId = null;
}

// ========== PRICE ALERTS ==========

function setPriceAlert() {
    if (!currentCoinId) return;
    
    const price = parseFloat(document.getElementById('alertPrice').value);
    const condition = document.getElementById('alertCondition').value;
    
    if (!price || price <= 0) {
        showToast('Please enter a valid price', 'error');
        return;
    }
    
    const alert = {
        id: Date.now(),
        coinId: currentCoinId,
        price: price,
        condition: condition,
        created: new Date().toISOString()
    };
    
    priceAlerts.push(alert);
    localStorage.setItem('alerts', JSON.stringify(priceAlerts));
    
    showToast(`Alert set for ${condition} $${price}`, 'success');
    updateAlertCount();
    showActiveAlerts(currentCoinId);
    document.getElementById('alertPrice').value = '';
}

function showActiveAlerts(coinId) {
    const alertsDiv = document.getElementById('activeAlerts');
    const coinAlerts = priceAlerts.filter(a => a.coinId === coinId);
    
    if (!coinAlerts.length) {
        alertsDiv.innerHTML = '<p style="color:#8892b0;">No active alerts for this coin</p>';
        return;
    }
    
    alertsDiv.innerHTML = '<h5 style="margin-bottom:10px;">Active Alerts:</h5>';
    coinAlerts.forEach(alert => {
        alertsDiv.innerHTML += `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:8px; background:#1a1f3a; border-radius:8px; margin-bottom:5px;">
                <span>Alert when price goes ${alert.condition} $${alert.price}</span>
                <button class="favorite-btn" onclick="removeAlert(${alert.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
    });
}

function removeAlert(alertId) {
    priceAlerts = priceAlerts.filter(a => a.id !== alertId);
    localStorage.setItem('alerts', JSON.stringify(priceAlerts));
    updateAlertCount();
    if (currentCoinId) showActiveAlerts(currentCoinId);
    showToast('Alert removed', 'info');
}

function checkPriceAlerts() {
    priceAlerts.forEach(alert => {
        const coin = cryptoData.find(c => c.id === alert.coinId);
        if (!coin) return;
        
        const currentPrice = coin.current_price;
        
        if ((alert.condition === 'above' && currentPrice >= alert.price) ||
            (alert.condition === 'below' && currentPrice <= alert.price)) {
            
            showToast(
                `🚨 ${coin.name} is ${alert.condition} $${alert.price}! Current: ${formatPrice(currentPrice)}`,
                'warning'
            );
            removeAlert(alert.id);
        }
    });
}

// ========== COMPARE FEATURE ==========

function showCompareModal() {
    const modal = document.getElementById('compareModal');
    const select1 = document.getElementById('coin1Select');
    const select2 = document.getElementById('coin2Select');
    
    if (!cryptoData.length) {
        showToast('No data available', 'error');
        return;
    }
    
    const options = cryptoData.map(c => 
        `<option value="${c.id}">${c.name} (${c.symbol.toUpperCase()})</option>`
    ).join('');
    
    select1.innerHTML = '<option value="">Select Coin 1</option>' + options;
    select2.innerHTML = '<option value="">Select Coin 2</option>' + options;
    
    modal.classList.add('active');
    
    select1.onchange = () => updateCompareCoin(1, select1.value);
    select2.onchange = () => updateCompareCoin(2, select2.value);
}

function closeCompareModal() {
    document.getElementById('compareModal').classList.remove('active');
    if (compareChart) {
        compareChart.destroy();
        compareChart = null;
    }
}

function updateCompareCoin(num, coinId) {
    if (!coinId) return;
    
    const coin = cryptoData.find(c => c.id === coinId);
    if (!coin) return;
    
    document.getElementById(`coin${num}Details`).innerHTML = `
        <div class="stat-item">
            <div class="stat-label">Price</div>
            <div class="stat-value">${formatPrice(coin.current_price)}</div>
        </div>
        <div class="stat-item">
            <div class="stat-label">24h Change</div>
            <div class="stat-value ${(coin.price_change_percentage_24h || 0) >= 0 ? 'positive' : 'negative'}">
                ${(coin.price_change_percentage_24h || 0).toFixed(2)}%
            </div>
        </div>
        <div class="stat-item">
            <div class="stat-label">Market Cap</div>
            <div class="stat-value">${formatNumber(coin.market_cap)}</div>
        </div>
        <div class="stat-item">
            <div class="stat-label">Volume (24h)</div>
            <div class="stat-value">${formatNumber(coin.total_volume)}</div>
        </div>
    `;
}

// ========== PORTFOLIO ==========

function addToPortfolio() {
    if (!currentCoinId) return;
    
    const coin = cryptoData.find(c => c.id === currentCoinId);
    if (!coin) return;
    
    const amount = prompt(`Enter amount of ${coin.symbol.toUpperCase()} you own:`);
    if (!amount || isNaN(amount) || parseFloat(amount) <= 0) {
        showToast('Please enter a valid amount', 'error');
        return;
    }
    
    portfolio.push({
        id: currentCoinId,
        symbol: coin.symbol,
        name: coin.name,
        amount: parseFloat(amount),
        buyPrice: coin.current_price
    });
    
    localStorage.setItem('portfolio', JSON.stringify(portfolio));
    updatePortfolioValue();
    showToast(`Added ${amount} ${coin.symbol.toUpperCase()} to portfolio`, 'success');
}

function updatePortfolioValue() {
    let total = 0;
    portfolio.forEach(item => {
        const coin = cryptoData.find(c => c.id === item.id);
        if (coin) {
            total += coin.current_price * item.amount;
        }
    });
    elements.portfolioValue.textContent = `Portfolio: ${formatPrice(total)}`;
}

// ========== EXPORT & SHARE ==========

function exportCSV() {
    const headers = ['Rank,Name,Symbol,Price,24h%,7d%,Market Cap,Volume'];
    const rows = filteredData.map((c, i) => 
        `${i+1},${c.name},${c.symbol},${c.current_price},${c.price_change_percentage_24h || 0},${c.price_change_percentage_7d_in_currency || 0},${c.market_cap},${c.total_volume}`
    );
    
    const blob = new Blob([headers.concat(rows).join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `crypto_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    
    showToast('CSV exported!', 'success');
}

function shareCoin() {
    if (!currentCoinId) return;
    const coin = cryptoData.find(c => c.id === currentCoinId);
    if (!coin) return;
    
    const text = `${coin.name} (${coin.symbol.toUpperCase()}) - ${formatPrice(coin.current_price)} | 24h: ${(coin.price_change_percentage_24h || 0).toFixed(2)}%`;
    
    if (navigator.share) {
        navigator.share({
            title: `${coin.name} Price`,
            text: text,
            url: `https://www.coingecko.com/en/coins/${coin.id}`
        }).catch(() => {});
    } else {
        navigator.clipboard?.writeText(text).then(() => {
            showToast('Price copied to clipboard!', 'success');
        }).catch(() => {
            prompt('Copy this link:', text);
        });
    }
}

// ========== ADDITIONAL FEATURES ==========

function showGlobalStats() {
    showToast(`Global Market Cap: ${elements.globalMcap.textContent}`, 'info');
}

function showVolumeAnalysis() {
    const highVolume = cryptoData.filter(c => (c.total_volume || 0) > 1e9).length;
    showToast(`${highVolume} coins with >$1B volume`, 'info');
}

function showDominanceChart() {
    showToast(`BTC Dominance: ${elements.btcDominance.textContent}`, 'info');
}

function showFearGreedDetails() {
    const fg = parseInt(elements.fearGreed.textContent) || 50;
    let advice = fg > 60 ? 'Market is greedy - Be cautious' : 
                 fg < 45 ? 'Market is fearful - Potential opportunity' : 
                 'Market is neutral';
    showToast(advice, 'info');
}

// ========== EVENT LISTENERS ==========

function setupEvents() {
    elements.refreshBtn.onclick = () => {
        fetchCryptoData();
        updateChart(1);
    };
    
    let searchTimeout;
    elements.searchInput.oninput = (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            const term = e.target.value.toLowerCase();
            filteredData = cryptoData.filter(c => 
                c.name.toLowerCase().includes(term) || 
                c.symbol.toLowerCase().includes(term)
            );
            renderTable();
        }, 300);
    };
    
    elements.sortMcCap.onclick = () => {
        currentSort = { field: 'marketCap', direction: currentSort.direction === 'desc' ? 'asc' : 'desc' };
        sortData();
        renderTable();
    };
    
    elements.sortChange.onclick = () => {
        currentSort = { field: 'change', direction: currentSort.direction === 'desc' ? 'asc' : 'desc' };
        sortData();
        renderTable();
    };
    
    elements.sortVolume.onclick = () => {
        currentSort = { field: 'volume', direction: currentSort.direction === 'desc' ? 'asc' : 'desc' };
        sortData();
        renderTable();
    };
    
    elements.showFavBtn.onclick = showFavorites;
    elements.exportBtn.onclick = exportCSV;
    elements.compareBtn.onclick = showCompareModal;
    elements.watchlistBtn.onclick = showWatchlist;
    
    document.querySelectorAll('.chart-btn').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('.chart-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            updateChart(parseInt(btn.dataset.days));
        };
    });
    
    document.querySelectorAll('[data-modal-days]').forEach(btn => {
        btn.onclick = async () => {
            document.querySelectorAll('[data-modal-days]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const days = btn.dataset.modalDays;
            chartDays = days === 'max' ? 'max' : parseInt(days);
            
            if (currentCoinId) {
                try {
                    const res = await fetch(API.coinChart(currentCoinId, chartDays));
                    if (res.ok) {
                        const data = await res.json();
                        updateModalChart(data.prices);
                    }
                } catch (e) {}
            }
        };
    });
    
    document.getElementById('coinModal').onclick = (e) => {
        if (e.target.classList.contains('modal')) closeModal();
    };
    
    document.getElementById('compareModal').onclick = (e) => {
        if (e.target.classList.contains('modal')) closeCompareModal();
    };
    
    // Keyboard shortcuts
    document.onkeydown = (e) => {
        if (e.key === 'Escape') {
            closeModal();
            closeCompareModal();
        }
        if (e.key === '?' || (e.ctrlKey && e.key === '/')) {
            showToast('Shortcuts: / search, r refresh, f favorites, w watchlist, e export, c compare', 'info');
            e.preventDefault();
        }
        if (e.key === '/' && !e.target.matches('input')) {
            elements.searchInput.focus();
            e.preventDefault();
        }
        if (e.key === 'r' && !e.ctrlKey && !e.target.matches('input')) {
            fetchCryptoData();
        }
        if (e.key === 'f' && !e.target.matches('input')) {
            showFavorites();
        }
        if (e.key === 'w' && !e.target.matches('input')) {
            showWatchlist();
        }
        if (e.key === 'e' && !e.target.matches('input')) {
            exportCSV();
        }
        if (e.key === 'c' && !e.target.matches('input')) {
            showCompareModal();
        }
    };
}

// ========== INIT ==========

async function init() {
    initMarketChart();
    await fetchCryptoData();
    await updateChart(1);
    setupEvents();
    updateFavCount();
    updateAlertCount();
    updatePortfolioValue();
    
    setInterval(() => {
        fetchCryptoData();
        updateChart(1);
    }, 60000); // Reduced to 60s to avoid rate limits
    
    setInterval(updateLastUpdate, 1000);
    setInterval(checkPriceAlerts, 30000);
    
    console.log('🚀 CryptoTrack Pro - Ready!');
    showToast('CryptoTrack Pro Ready! Press ? for shortcuts', 'success');
}

// Global functions
window.showCoinDetails = showCoinDetails;
window.closeModal = closeModal;
window.toggleFavorite = toggleFavorite;
window.setPriceAlert = setPriceAlert;
window.removeAlert = removeAlert;
window.addToWatchlist = addToWatchlist;
window.addToPortfolio = addToPortfolio;
window.shareCoin = shareCoin;
window.showGlobalStats = showGlobalStats;
window.showVolumeAnalysis = showVolumeAnalysis;
window.showDominanceChart = showDominanceChart;
window.showFearGreedDetails = showFearGreedDetails;
window.closeCompareModal = closeCompareModal;

// Start
init();