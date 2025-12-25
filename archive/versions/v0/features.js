/**
 * features.js
 * Compute all 15 literature-grounded features for price paths
 * 
 * Feature Sources:
 * - Nolte & Schneider (2018): lastNTrend, belowStartDays
 * - Duxbury & Summers (2018): meanAbsChg (STRONGEST), numDirectionChanges, numPeaks, numTroughs, priceRange
 * - Grosshans & Zeisberger (2018): halfDiff (convexity)
 * - Borsboom & Zeisberger (2020): maxPosition, minPosition, largestDrop, largestGain, maxDrawdown
 * - Traditional: vol, totalReturn
 */

var Features = {
    
    /**
     * Compute ALL features for a given set of ordered returns
     * This is the main function to call
     * @param {number[]} orderedReturns - Returns in display order
     * @returns {object} - Object containing all 15 features
     */
    calculate: function(orderedReturns) {
        // Generate price path
        var prices = Prices.fromReturns(orderedReturns, 1.0);
        var n = orderedReturns.length;
        
        // Compute all features
        return {
            // === OVERALL RETURN ===
            totalReturn: this.calcTotalReturn(orderedReturns),
            
            // === RECENCY (Nolte & Schneider) ===
            lastNTrend: this.calcLastNTrend(orderedReturns, Config.RECENCY_PERIODS),
            
            // === VOLATILITY PERCEPTION (Duxbury & Summers - STRONGEST predictor) ===
            meanAbsChg: this.calcMeanAbsChg(prices),
            
            // === TRADITIONAL VOLATILITY ===
            vol: this.calcVolatility(orderedReturns),
            
            // === RANGE / AMPLITUDE ===
            priceRange: this.calcPriceRange(prices),
            
            // === DIRECTION CHANGES (Duxbury & Summers - irregularity) ===
            numDirectionChanges: this.calcDirectionChanges(orderedReturns),
            
            // === EXTREMA COUNTS ===
            numPeaks: this.calcNumPeaks(prices),
            numTroughs: this.calcNumTroughs(prices),
            
            // === EXTREMA POSITIONS (Borsboom - where highs/lows occur) ===
            maxPosition: this.calcMaxPosition(prices),
            minPosition: this.calcMinPosition(prices),
            
            // === CONVEXITY / SHAPE (Grosshans & Zeisberger) ===
            halfDiff: this.calcHalfDiff(orderedReturns),
            
            // === LOSS FOCUS (Nolte & Schneider) ===
            belowStartDays: this.calcBelowStartDays(prices),
            
            // === DRAWDOWN (risk perception) ===
            maxDrawdown: this.calcMaxDrawdown(prices),
            
            // === CRASHES / RECOVERIES (Borsboom) ===
            largestDrop: this.calcLargestDrop(orderedReturns),
            largestGain: this.calcLargestGain(orderedReturns)
        };
    },
    
    /**
     * Total cumulative return (multiplicative compounding)
     */
    calcTotalReturn: function(returns) {
        var cumulative = 1;
        for (var i = 0; i < returns.length; i++) {
            cumulative *= (1 + returns[i]);
        }
        return cumulative - 1;
    },
    
    /**
     * Mean of last N returns (recency effect)
     * Nolte & Schneider: Last 5 of 25 periods = 20% of path
     */
    calcLastNTrend: function(returns, n) {
        n = n || Config.RECENCY_PERIODS;
        if (returns.length < n) {
            n = returns.length;
        }
        var lastN = returns.slice(-n);
        return Utils.mean(lastN);
    },
    
    /**
     * Mean absolute price change (Duxbury & Summers)
     * THIS IS THE STRONGEST PREDICTOR OF PERCEIVED VOLATILITY
     */
    calcMeanAbsChg: function(prices) {
        var sum = 0;
        for (var i = 1; i < prices.length; i++) {
            sum += Math.abs(prices[i] - prices[i - 1]);
        }
        return sum / (prices.length - 1);
    },
    
    /**
     * Standard deviation of returns (traditional volatility)
     */
    calcVolatility: function(returns) {
        return Utils.std(returns, 1);
    },
    
    /**
     * Price range (max - min)
     */
    calcPriceRange: function(prices) {
        return Utils.max(prices) - Utils.min(prices);
    },
    
    /**
     * Number of direction changes in returns
     * A direction change occurs when sign(r[i]) != sign(r[i-1])
     */
    calcDirectionChanges: function(returns) {
        var changes = 0;
        for (var i = 1; i < returns.length; i++) {
            var prevSign = Math.sign(returns[i - 1]);
            var currSign = Math.sign(returns[i]);
            if (prevSign !== currSign && prevSign !== 0 && currSign !== 0) {
                changes++;
            }
        }
        return changes;
    },
    
    /**
     * Number of local peaks (price higher than both neighbors)
     */
    calcNumPeaks: function(prices) {
        var count = 0;
        for (var i = 1; i < prices.length - 1; i++) {
            if (prices[i] > prices[i - 1] && prices[i] > prices[i + 1]) {
                count++;
            }
        }
        return count;
    },
    
    /**
     * Number of local troughs (price lower than both neighbors)
     */
    calcNumTroughs: function(prices) {
        var count = 0;
        for (var i = 1; i < prices.length - 1; i++) {
            if (prices[i] < prices[i - 1] && prices[i] < prices[i + 1]) {
                count++;
            }
        }
        return count;
    },
    
    /**
     * Position of maximum price (0 = start, 1 = end)
     * Borsboom: Position of highs/lows affects perception
     */
    calcMaxPosition: function(prices) {
        var maxIdx = Utils.argmax(prices);
        return maxIdx / (prices.length - 1);
    },
    
    /**
     * Position of minimum price (0 = start, 1 = end)
     */
    calcMinPosition: function(prices) {
        var minIdx = Utils.argmin(prices);
        return minIdx / (prices.length - 1);
    },
    
    /**
     * Half difference (second half sum - first half sum)
     * Measures convexity/shape (Grosshans & Zeisberger)
     * Positive = down-up (convex), Negative = up-down (concave)
     */
    calcHalfDiff: function(returns) {
        var n = returns.length;
        var midpoint = Math.floor(n / 2);
        
        var firstHalf = 0;
        for (var i = 0; i < midpoint; i++) {
            firstHalf += returns[i];
        }
        
        var secondHalf = 0;
        for (var i = midpoint; i < n; i++) {
            secondHalf += returns[i];
        }
        
        return secondHalf - firstHalf;
    },
    
    /**
     * Days price is below starting price (loss focus)
     * Nolte & Schneider: Time below reference point
     */
    calcBelowStartDays: function(prices) {
        var startPrice = prices[0];
        var count = 0;
        for (var i = 1; i < prices.length; i++) {
            if (prices[i] < startPrice) {
                count++;
            }
        }
        return count;
    },
    
    /**
     * Maximum drawdown (peak-to-trough decline)
     */
    calcMaxDrawdown: function(prices) {
        var maxDrawdown = 0;
        var peak = prices[0];
        
        for (var i = 1; i < prices.length; i++) {
            if (prices[i] > peak) {
                peak = prices[i];
            } else {
                var drawdown = (peak - prices[i]) / peak;
                if (drawdown > maxDrawdown) {
                    maxDrawdown = drawdown;
                }
            }
        }
        
        return maxDrawdown;
    },
    
    /**
     * Largest single-period negative return (crash indicator)
     */
    calcLargestDrop: function(returns) {
        return Utils.min(returns);
    },
    
    /**
     * Largest single-period positive return (recovery indicator)
     */
    calcLargestGain: function(returns) {
        return Utils.max(returns);
    },
    
    // === COMPARISON UTILITIES ===
    
    /**
     * Compute feature difference between two feature sets
     */
    difference: function(f1, f2) {
        var diff = {};
        for (var key in f1) {
            if (f1.hasOwnProperty(key) && f2.hasOwnProperty(key)) {
                diff[key] = f1[key] - f2[key];
            }
        }
        return diff;
    },
    
    /**
     * Compute absolute feature difference
     */
    absDifference: function(f1, f2) {
        var diff = {};
        for (var key in f1) {
            if (f1.hasOwnProperty(key) && f2.hasOwnProperty(key)) {
                diff[key] = Math.abs(f1[key] - f2[key]);
            }
        }
        return diff;
    },
    
    /**
     * Normalize features to [0,1] range using Config ranges
     */
    normalize: function(features) {
        return Utils.normalizeFeatures(features, Config.FEATURE_RANGES);
    },
    
    /**
     * Compute weighted distance between two feature sets
     * Features are normalized first, then weighted distance computed
     */
    distance: function(f1, f2) {
        var norm1 = this.normalize(f1);
        var norm2 = this.normalize(f2);
        return Utils.weightedDistance(norm1, norm2, Config.FEATURE_WEIGHTS);
    },
    
    /**
     * Check if features pass all filtering criteria
     */
    passesFilters: function(features) {
        return Utils.passesFilters(features, Config.BASE_FILTERS);
    },
    
    /**
     * Format features for display
     */
    format: function(features) {
        var formatted = {};
        for (var key in features) {
            if (features.hasOwnProperty(key)) {
                var value = features[key];
                if (typeof value === 'number') {
                    // Determine formatting based on feature type
                    if (key.indexOf('num') === 0 || key === 'belowStartDays') {
                        formatted[key] = Math.round(value);
                    } else if (key.indexOf('Position') !== -1) {
                        formatted[key] = Utils.formatNumber(value, 2);
                    } else {
                        formatted[key] = Utils.formatNumber(value, 4);
                    }
                } else {
                    formatted[key] = value;
                }
            }
        }
        return formatted;
    },
    
    /**
     * Get feature names grouped by category
     */
    getFeatureCategories: function() {
        return {
            'Return': ['totalReturn'],
            'Recency': ['lastNTrend'],
            'Volatility Perception': ['meanAbsChg', 'vol'],
            'Range/Amplitude': ['priceRange'],
            'Direction/Irregularity': ['numDirectionChanges'],
            'Extrema': ['numPeaks', 'numTroughs', 'maxPosition', 'minPosition'],
            'Shape/Convexity': ['halfDiff'],
            'Loss Focus': ['belowStartDays', 'maxDrawdown'],
            'Crashes/Recoveries': ['largestDrop', 'largestGain']
        };
    },
    
    /**
     * Get feature descriptions for UI
     */
    getFeatureDescriptions: function() {
        return {
            totalReturn: 'Overall cumulative return (multiplicative)',
            lastNTrend: 'Mean of last ' + Config.RECENCY_PERIODS + ' returns (recency)',
            meanAbsChg: 'Mean absolute price change (STRONGEST volatility predictor)',
            vol: 'Standard deviation of returns',
            priceRange: 'Max price minus min price',
            numDirectionChanges: 'Count of sign changes in returns',
            numPeaks: 'Count of local price maxima',
            numTroughs: 'Count of local price minima',
            maxPosition: 'Position of max price (0=start, 1=end)',
            minPosition: 'Position of min price (0=start, 1=end)',
            halfDiff: 'Second half returns minus first half (convexity)',
            belowStartDays: 'Days price below starting price',
            maxDrawdown: 'Maximum peak-to-trough decline',
            largestDrop: 'Largest single negative return',
            largestGain: 'Largest single positive return'
        };
    }
};
