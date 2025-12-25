/**
 * prices.js - Convert return sequences to price paths
 * 
 * Prices are normalized to start at 1.0 at period 0.
 * Each period: price[t] = price[t-1] * (1 + return[t])
 */

const Prices = {
    /**
     * Convert returns to price path
     * @param {number[]} returns - Return sequence
     * @param {number} startPrice - Starting price (default 1.0)
     * @returns {number[]} Price path (length = returns.length + 1)
     */
    fromReturns: function(returns, startPrice = 1.0) {
        const prices = [startPrice];
        let price = startPrice;
        
        for (const r of returns) {
            price = price * (1 + r);
            prices.push(price);
        }
        
        return prices;
    },
    
    /**
     * Convert price path back to returns
     * @param {number[]} prices - Price path
     * @returns {number[]} Returns (length = prices.length - 1)
     */
    toReturns: function(prices) {
        const returns = [];
        for (let i = 1; i < prices.length; i++) {
            returns.push((prices[i] - prices[i-1]) / prices[i-1]);
        }
        return returns;
    },
    
    /**
     * Get price statistics
     * @param {number[]} prices - Price path
     * @returns {object} Statistics
     */
    getStats: function(prices) {
        return {
            start: prices[0],
            end: prices[prices.length - 1],
            min: Utils.min(prices),
            max: Utils.max(prices),
            range: Utils.max(prices) - Utils.min(prices),
            totalReturn: (prices[prices.length - 1] - prices[0]) / prices[0]
        };
    },
    
    /**
     * Normalize prices to start at 1.0
     * @param {number[]} prices - Price path
     * @returns {number[]} Normalized prices
     */
    normalize: function(prices) {
        const start = prices[0];
        return prices.map(p => p / start);
    },
    
    /**
     * Calculate drawdown at each point
     * @param {number[]} prices - Price path
     * @returns {number[]} Drawdowns (negative values)
     */
    drawdowns: function(prices) {
        const drawdowns = [];
        let peak = prices[0];
        
        for (const price of prices) {
            peak = Math.max(peak, price);
            const dd = (price - peak) / peak;
            drawdowns.push(dd);
        }
        
        return drawdowns;
    },
    
    /**
     * Get maximum drawdown
     * @param {number[]} prices - Price path
     * @returns {number} Maximum drawdown (negative value)
     */
    maxDrawdown: function(prices) {
        return Utils.min(this.drawdowns(prices));
    },
    
    /**
     * Find peaks in price path
     * @param {number[]} prices - Price path
     * @returns {number[]} Indices of peaks
     */
    findPeaks: function(prices) {
        const peaks = [];
        for (let i = 1; i < prices.length - 1; i++) {
            if (prices[i] > prices[i-1] && prices[i] > prices[i+1]) {
                peaks.push(i);
            }
        }
        return peaks;
    },
    
    /**
     * Find troughs in price path
     * @param {number[]} prices - Price path
     * @returns {number[]} Indices of troughs
     */
    findTroughs: function(prices) {
        const troughs = [];
        for (let i = 1; i < prices.length - 1; i++) {
            if (prices[i] < prices[i-1] && prices[i] < prices[i+1]) {
                troughs.push(i);
            }
        }
        return troughs;
    },
    
    /**
     * Calculate average price path from multiple paths
     * @param {number[][]} pricePaths - Array of price paths
     * @returns {number[]} Average path
     */
    averagePath: function(pricePaths) {
        if (pricePaths.length === 0) return [];
        
        const len = pricePaths[0].length;
        const avg = [];
        
        for (let i = 0; i < len; i++) {
            const values = pricePaths.map(p => p[i]);
            avg.push(Utils.mean(values));
        }
        
        return avg;
    },
    
    /**
     * Get percentile bands from multiple paths
     * @param {number[][]} pricePaths - Array of price paths
     * @param {number[]} percentiles - Percentiles to calculate (e.g., [10, 25, 50, 75, 90])
     * @returns {object} Object with percentile arrays
     */
    percentileBands: function(pricePaths, percentiles = [10, 25, 50, 75, 90]) {
        if (pricePaths.length === 0) return {};
        
        const len = pricePaths[0].length;
        const bands = {};
        
        percentiles.forEach(p => {
            bands['p' + p] = [];
        });
        
        for (let i = 0; i < len; i++) {
            const values = pricePaths.map(path => path[i]);
            percentiles.forEach(p => {
                bands['p' + p].push(Utils.percentile(values, p));
            });
        }
        
        return bands;
    },
    
    /**
     * Calculate where price ends relative to pool distribution
     * @param {number} finalPrice - Final price
     * @param {number[]} allFinalPrices - All final prices in pool
     * @returns {number} Percentile rank (0-100)
     */
    percentileRank: function(finalPrice, allFinalPrices) {
        const below = allFinalPrices.filter(p => p < finalPrice).length;
        return (below / allFinalPrices.length) * 100;
    }
};
