/**
 * prices.js - Price series generation from returns
 * 
 * IMPORTANT: Prices are normalized so the FINAL price = 1.0
 * This means the starting price varies based on cumulative returns.
 * This prevents subjects from easily recognizing that P1 and P2 come from the same base.
 */

const Prices = {
    /**
     * Convert returns to prices, normalized so END price = 1.0
     * @param {Array} returns - Array of period returns
     * @returns {Array} prices - Prices normalized to end at 1.0
     */
    fromReturns: function(returns) {
        // First, compute prices starting from 1.0
        const rawPrices = [1.0];
        for (let i = 0; i < returns.length; i++) {
            rawPrices.push(rawPrices[i] * (1 + returns[i]));
        }
        
        // Now normalize so the LAST price = 1.0
        const endPrice = rawPrices[rawPrices.length - 1];
        const normalizedPrices = rawPrices.map(p => p / endPrice);
        
        return normalizedPrices;
    },

    /**
     * Convert returns to prices, normalized so START price = 1.0 (legacy)
     */
    fromReturnsStartNormalized: function(returns) {
        const prices = [1.0];
        for (let i = 0; i < returns.length; i++) {
            prices.push(prices[i] * (1 + returns[i]));
        }
        return prices;
    },

    /**
     * Get the implied starting price (what the start would be if end = 1.0)
     */
    getStartPrice: function(returns) {
        let cumReturn = 1.0;
        for (const r of returns) {
            cumReturn *= (1 + r);
        }
        return 1 / cumReturn;  // If we end at 1.0, start must be 1/cumReturn
    },

    /**
     * Calculate total return from prices
     */
    totalReturn: function(prices) {
        return (prices[prices.length - 1] / prices[0]) - 1;
    },

    /**
     * Calculate returns from prices
     */
    toReturns: function(prices) {
        const returns = [];
        for (let i = 1; i < prices.length; i++) {
            returns.push((prices[i] / prices[i - 1]) - 1);
        }
        return returns;
    },

    /**
     * Get min and max prices
     */
    getRange: function(prices) {
        return {
            min: Math.min(...prices),
            max: Math.max(...prices)
        };
    },

    /**
     * Find period where maximum price occurs
     */
    maxPeriod: function(prices) {
        let maxIdx = 0;
        for (let i = 1; i < prices.length; i++) {
            if (prices[i] > prices[maxIdx]) maxIdx = i;
        }
        return maxIdx;
    },

    /**
     * Find period where minimum price occurs
     */
    minPeriod: function(prices) {
        let minIdx = 0;
        for (let i = 1; i < prices.length; i++) {
            if (prices[i] < prices[minIdx]) minIdx = i;
        }
        return minIdx;
    }
};
