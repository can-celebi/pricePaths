/**
 * config.js
 * Configuration parameters for the Price Path Generator
 * Based on Zeisberger et al. process and literature-grounded features
 */

var Config = {
    
    // === ZEISBERGER PROCESS PARAMETERS ===
    PERIODS: 25,                    // Number of periods in each price history
    P_UP: 0.60,                     // Probability of positive return (60/40 split)
    
    // Possible returns (equiprobable within direction)
    RET_UP: [0.01, 0.03, 0.05],     // +1%, +3%, +5%
    RET_DOWN: [-0.01, -0.03, -0.05], // -1%, -3%, -5%
    
    // === GENERATION PARAMETERS ===
    POOL_SIZE: 100,                 // Number of different base return sets to generate
    CANDIDATES_PER_BASE: 10000,     // Permutations to try when finding P2 match
    NUM_SUBJECTS: 1000,             // Total subject assignment packages
    TASKS_PER_BLOCK: 5,             // Pre/post intervention tasks each
    
    // === RECENCY PARAMETER ===
    // Nolte & Schneider used last 5 of 25 periods = 20%
    // For 25 periods: 20% = 5 periods
    RECENCY_PERIODS: 5,
    
    // === FEATURE WEIGHTS FOR MATCHING ===
    // Higher weight = more important for matching P1 to P2
    // Tier 1 (Critical): weight 2.0
    // Tier 2 (Important): weight 1.5  
    // Tier 3 (Monitor): weight 1.0
    FEATURE_WEIGHTS: {
        // Tier 1 - Critical (must be balanced)
        totalReturn: 2.0,           // Overall cumulative return
        halfDiff: 2.0,              // Convexity/shape (Grosshans & Zeisberger)
        priceRange: 2.0,            // Max-Min price (Duxbury & Summers)
        
        // Tier 2 - Important
        meanAbsChg: 1.5,            // STRONGEST volatility predictor (Duxbury & Summers)
        maxDrawdown: 1.5,           // Perceived risk (Borsboom & Zeisberger)
        lastNTrend: 1.5,            // Recency effect (Nolte & Schneider)
        
        // Tier 3 - Monitor
        vol: 1.0,                   // Standard deviation of returns
        numDirectionChanges: 1.0,   // Perceived irregularity
        numPeaks: 1.0,              // Local maxima count
        numTroughs: 1.0,            // Local minima count
        maxPosition: 1.0,           // When max occurs (0-1 scale)
        minPosition: 1.0,           // When min occurs (0-1 scale)
        belowStartDays: 1.0,        // Loss focus (Nolte & Schneider)
        largestDrop: 1.0,           // Crash indicator (Borsboom)
        largestGain: 1.0            // Recovery indicator (Borsboom)
    },
    
    // === FEATURE NORMALIZATION RANGES ===
    // Used to normalize features to [0,1] range before computing distances
    // Based on theoretical/empirical ranges for Zeisberger 25-period paths
    FEATURE_RANGES: {
        totalReturn: { min: -0.50, max: 0.80 },     // Typical range
        halfDiff: { min: -0.40, max: 0.40 },
        priceRange: { min: 0.05, max: 0.60 },
        meanAbsChg: { min: 0.01, max: 0.06 },
        maxDrawdown: { min: 0.00, max: 0.50 },
        lastNTrend: { min: -0.05, max: 0.05 },
        vol: { min: 0.01, max: 0.05 },
        numDirectionChanges: { min: 5, max: 20 },
        numPeaks: { min: 2, max: 12 },
        numTroughs: { min: 2, max: 12 },
        maxPosition: { min: 0, max: 1 },
        minPosition: { min: 0, max: 1 },
        belowStartDays: { min: 0, max: 25 },
        largestDrop: { min: -0.05, max: 0 },
        largestGain: { min: 0, max: 0.05 }
    },
    
    // === FILTERING THRESHOLDS ===
    // Bases outside these ranges are rejected to ensure reasonable paths
    BASE_FILTERS: {
        totalReturn: { min: -0.40, max: 0.70 },    // Reject extreme cumulative returns
        maxDrawdown: { max: 0.45 },                 // Reject paths with >45% drawdown
        priceRange: { min: 0.08 }                   // Require minimum price variation
    },
    
    // === MATCHING THRESHOLDS ===
    MIN_PERMUTATION_DISTANCE: 0.001,  // P2 must be at least this different from P1
    
    // === CHART SETTINGS ===
    CHART: {
        WIDTH: 600,
        HEIGHT: 400,
        MARGIN: { top: 20, right: 30, bottom: 40, left: 50 },
        COLORS: {
            P1: '#2563eb',          // Blue
            P2: '#dc2626',          // Red
            GRID: '#e5e7eb',
            AXIS: '#374151',
            REFERENCE: '#9ca3af'
        }
    },
    
    // === REAL MARKET STATISTICS (for reference) ===
    // From empirical research on S&P 500
    REAL_MARKET: {
        pUp: 0.537,                 // 53.7% up days historically
        dailyVolatility: 0.012,     // 1.2% daily SD
        annualVolatility: 0.19,     // 19% annual
        avgIntraYearDrawdown: 0.14, // 14% average max drawdown per year
        kurtosis: { typical: 15, high: 74 }  // Fat tails
    }
};

// Freeze config to prevent accidental modification
if (typeof Object.freeze === 'function') {
    Object.freeze(Config);
    Object.freeze(Config.FEATURE_WEIGHTS);
    Object.freeze(Config.FEATURE_RANGES);
    Object.freeze(Config.BASE_FILTERS);
    Object.freeze(Config.CHART);
    Object.freeze(Config.REAL_MARKET);
}
