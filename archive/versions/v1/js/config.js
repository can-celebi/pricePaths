/**
 * config.js - Complete configuration for Price Path Generator
 */

const Config = {
    // === ZEISBERGER PROCESS PARAMETERS ===
    zeisberger: {
        magnitudes: [0.01, 0.03, 0.05],  // 1%, 3%, 5% return magnitudes
        weights: [0.50, 0.35, 0.15]       // Probability weights for each magnitude
    },

    // === RECENCY PARAMETER ===
    recency: {
        lastN: 5  // Last N periods for trend calculation
    },

    // === FEATURE TIERS ===
    features: {
        tier1: { weight: 2.0, features: ['totalReturn', 'halfDiff', 'priceRange'] },
        tier2: { weight: 1.5, features: ['meanAbsChg', 'maxDrawdown', 'lastNTrend'] },
        tier3: { weight: 1.0, features: ['vol', 'numDirectionChanges', 'numPeaks', 'numTroughs',
                   'maxPosition', 'minPosition', 'belowStartDays', 'largestDrop', 'largestGain'] }
    },

    // === FEATURE WEIGHTS FOR DISTANCE CALCULATION ===
    featureWeights: {
        totalReturn: 2.0,
        halfDiff: 2.0,
        priceRange: 2.0,
        meanAbsChg: 1.5,
        maxDrawdown: 1.5,
        lastNTrend: 1.5,
        vol: 1.0,
        numDirectionChanges: 1.0,
        numPeaks: 1.0,
        numTroughs: 1.0,
        maxPosition: 1.0,
        minPosition: 1.0,
        belowStartDays: 1.0,
        largestDrop: 1.0,
        largestGain: 1.0
    },

    // === NORMALIZATION RANGES FOR FEATURES ===
    normalizationRanges: {
        totalReturn: [-0.50, 0.80],
        halfDiff: [-0.40, 0.40],
        priceRange: [0.05, 0.60],
        meanAbsChg: [0.01, 0.06],
        maxDrawdown: [0.00, 0.50],
        lastNTrend: [-0.05, 0.05],
        vol: [0.01, 0.05],
        numDirectionChanges: [5, 20],
        numPeaks: [2, 12],
        numTroughs: [2, 12],
        maxPosition: [0, 1],
        minPosition: [0, 1],
        belowStartDays: [0, 25],
        largestDrop: [-0.05, 0],
        largestGain: [0, 0.05]
    },

    // === FILTERING THRESHOLDS ===
    filters: {
        totalReturn: { min: -0.40, max: 0.70 },
        maxDrawdown: { max: 0.45 },
        priceRange: { min: 0.08 }
    },

    // === CHART COLORS ===
    colors: {
        p1: '#2563eb',
        p2: '#dc2626',
        grid: '#e5e7eb',
        axis: '#374151',
        text: '#6b7280',
        positive: '#10b981',
        negative: '#ef4444',
        average: '#8b5cf6'
    },

    // === FEATURE DESCRIPTIONS FOR TOOLTIPS ===
    featureDescriptions: {
        totalReturn: 'Cumulative return (multiplicative)',
        halfDiff: 'Convexity: 2nd half − 1st half mean (Grosshans & Zeisberger 2018)',
        priceRange: 'Max − Min price (Duxbury & Summers 2018)',
        meanAbsChg: 'Mean |Δprice| - strongest volatility predictor (Duxbury & Summers 2018)',
        maxDrawdown: 'Largest peak-to-trough decline (Borsboom & Zeisberger 2020)',
        lastNTrend: 'Mean of last N returns - recency effect (Nolte & Schneider 2018)',
        vol: 'Standard deviation of returns',
        numDirectionChanges: 'Number of sign reversals in returns',
        numPeaks: 'Number of local maxima',
        numTroughs: 'Number of local minima',
        maxPosition: 'When maximum price occurs (0=start, 1=end)',
        minPosition: 'When minimum price occurs (0=start, 1=end)',
        belowStartDays: 'Days below starting price (Nolte & Schneider 2018)',
        largestDrop: 'Largest single negative return',
        largestGain: 'Largest single positive return'
    }
};
