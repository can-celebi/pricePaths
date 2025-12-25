/**
 * features.js - Feature calculations for price paths
 * 
 * NOTE: Prices are normalized so END = 1.0
 * "Below start" features measure relative to the starting price
 */

const Features = {
    /**
     * Calculate all 15 features for a price path
     */
    calculate: function(prices, returns) {
        return {
            totalReturn: this.totalReturn(prices),
            halfDiff: this.halfDiff(returns),
            priceRange: this.priceRange(prices),
            meanAbsChg: this.meanAbsoluteChange(prices),
            maxDrawdown: this.maxDrawdown(prices),
            lastNTrend: this.lastNTrend(returns, Config.recency.lastN),
            vol: Utils.std(returns),
            numDirectionChanges: this.directionChanges(returns),
            numPeaks: this.countPeaks(prices),
            numTroughs: this.countTroughs(prices),
            maxPosition: this.maxPosition(prices),
            minPosition: this.minPosition(prices),
            belowStartDays: this.belowStartDays(prices),
            largestDrop: Utils.min(returns),
            largestGain: Utils.max(returns)
        };
    },

    totalReturn: function(prices) {
        // Note: with END=1.0 normalization, totalReturn = (1/startPrice) - 1
        return (prices[prices.length - 1] / prices[0]) - 1;
    },

    halfDiff: function(returns) {
        const mid = Math.floor(returns.length / 2);
        const firstHalf = returns.slice(0, mid);
        const secondHalf = returns.slice(mid);
        return Utils.mean(secondHalf) - Utils.mean(firstHalf);
    },

    priceRange: function(prices) {
        return Utils.max(prices) - Utils.min(prices);
    },

    meanAbsoluteChange: function(prices) {
        let sum = 0;
        for (let i = 1; i < prices.length; i++) {
            sum += Math.abs(prices[i] - prices[i-1]);
        }
        return sum / (prices.length - 1);
    },

    maxDrawdown: function(prices) {
        let maxDD = 0;
        let peak = prices[0];
        for (let i = 1; i < prices.length; i++) {
            if (prices[i] > peak) peak = prices[i];
            const dd = (peak - prices[i]) / peak;
            if (dd > maxDD) maxDD = dd;
        }
        return maxDD;
    },

    lastNTrend: function(returns, n) {
        return Utils.mean(returns.slice(-n));
    },

    directionChanges: function(returns) {
        let changes = 0;
        for (let i = 1; i < returns.length; i++) {
            if (returns[i] * returns[i-1] < 0) changes++;
        }
        return changes;
    },

    countPeaks: function(prices) {
        let peaks = 0;
        for (let i = 1; i < prices.length - 1; i++) {
            if (prices[i] > prices[i-1] && prices[i] > prices[i+1]) peaks++;
        }
        return peaks;
    },

    countTroughs: function(prices) {
        let troughs = 0;
        for (let i = 1; i < prices.length - 1; i++) {
            if (prices[i] < prices[i-1] && prices[i] < prices[i+1]) troughs++;
        }
        return troughs;
    },

    maxPosition: function(prices) {
        let maxIdx = 0;
        for (let i = 1; i < prices.length; i++) {
            if (prices[i] > prices[maxIdx]) maxIdx = i;
        }
        return maxIdx / (prices.length - 1);
    },

    minPosition: function(prices) {
        let minIdx = 0;
        for (let i = 1; i < prices.length; i++) {
            if (prices[i] < prices[minIdx]) minIdx = i;
        }
        return minIdx / (prices.length - 1);
    },

    belowStartDays: function(prices) {
        const start = prices[0];
        return prices.filter(p => p < start).length;
    },

    passesFilters: function(features) {
        const filters = Config.filters;
        if (filters.totalReturn) {
            if (features.totalReturn < filters.totalReturn.min ||
                features.totalReturn > filters.totalReturn.max) return false;
        }
        if (filters.maxDrawdown?.max !== undefined) {
            if (features.maxDrawdown > filters.maxDrawdown.max) return false;
        }
        if (filters.priceRange?.min !== undefined) {
            if (features.priceRange < filters.priceRange.min) return false;
        }
        return true;
    },

    distance: function(f1, f2) {
        const weights = Config.featureWeights;
        const ranges = Config.normalizationRanges;
        let sumSquared = 0;
        let totalWeight = 0;
        
        for (const key in weights) {
            if (f1.hasOwnProperty(key) && f2.hasOwnProperty(key)) {
                const range = ranges[key];
                const rangeSize = range[1] - range[0];
                if (rangeSize === 0) continue;
                
                const norm1 = (f1[key] - range[0]) / rangeSize;
                const norm2 = (f2[key] - range[0]) / rangeSize;
                sumSquared += weights[key] * Math.pow(norm1 - norm2, 2);
                totalWeight += weights[key];
            }
        }
        
        return totalWeight > 0 ? Math.sqrt(sumSquared / totalWeight) : 0;
    },

    getTier: function(featureName) {
        const tier1 = ['totalReturn', 'halfDiff', 'priceRange'];
        const tier2 = ['meanAbsChg', 'maxDrawdown', 'lastNTrend'];
        if (tier1.includes(featureName)) return 1;
        if (tier2.includes(featureName)) return 2;
        return 3;
    },

    getAllNames: function() {
        return Object.keys(Config.featureWeights);
    }
};
