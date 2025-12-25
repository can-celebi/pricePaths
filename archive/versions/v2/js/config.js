/**
 * config.js - Complete configuration for Price Path Generator
 * 
 * CALIBRATION SOURCES:
 * - Zeisberger (2017): Price path generation process
 * - Nolte & Schneider (2018): Recency effects, loss focus
 * - Duxbury & Summers (2018): Mean absolute change as volatility predictor
 * - Grosshans & Zeisberger (2018): Convexity (halfDiff) effects
 * - Borsboom & Zeisberger (2020): Peak/trough timing, crashes
 * - S&P 500 empirical data (1950-2023): Real-world calibration
 */

const Config = {
    // === ZEISBERGER PROCESS PARAMETERS ===
    zeisberger: {
        magnitudes: [0.01, 0.03, 0.05],  // 1%, 3%, 5% return magnitudes
        weights: [0.50, 0.35, 0.15]       // Probability weights
    },

    // === S&P 500 EMPIRICAL BENCHMARKS ===
    // Source: Daily S&P 500 data 1950-2023
    sp500Benchmarks: {
        dailyVolatility: { mean: 0.012, std: 0.008, description: "Daily standard deviation ~1.2%" },
        probUpDay: { mean: 0.535, std: 0.02, description: "53-54% of days are positive" },
        avgAnnualDrawdown: { mean: 0.14, std: 0.08, description: "Average intra-year drawdown ~14%" },
        avgAnnualReturn: { mean: 0.105, std: 0.17, description: "Average annual return ~10.5%" },
        // For 25-day windows (approximately 1 trading month)
        monthly: {
            expectedReturn: 0.008,  // ~0.8% per month
            volatility: 0.045,      // ~4.5% monthly volatility
            probPositive: 0.60,     // ~60% of months positive
            avgDrawdown: 0.05,      // ~5% average monthly drawdown
            maxDrawdown: { p50: 0.08, p90: 0.15 }  // 50th/90th percentile
        }
    },

    // === RECENCY PARAMETER ===
    recency: {
        lastN: 5  // Last 20% of periods (5 of 25) - Nolte & Schneider (2018)
    },

    // === P1/P2 MATCHING PARAMETERS ===
    matching: {
        returnNoisePercent: 2.5,  // ±2.5% noise added to P2 total return
        minMatchDistance: 0.05,   // Minimum feature distance (prevents too-similar pairs)
        maxMatchDistance: 0.30    // Maximum acceptable distance
    },

    // === FEATURE TIERS (Literature-based importance) ===
    features: {
        tier1: { 
            weight: 1.5, 
            features: ['totalReturn', 'halfDiff', 'priceRange'],
            description: 'Critical features that most influence perception'
        },
        tier2: { 
            weight: 1.2, 
            features: ['meanAbsChg', 'maxDrawdown', 'lastNTrend'],
            description: 'Important features with strong empirical support'
        },
        tier3: { 
            weight: 1.0, 
            features: ['vol', 'numDirectionChanges', 'numPeaks', 'numTroughs',
                       'maxPosition', 'minPosition', 'belowStartDays', 'largestDrop', 'largestGain'],
            description: 'Standard features for comprehensive matching'
        }
    },

    // === FEATURE WEIGHTS ===
    // All features weighted equally (1.0) - pool diversity reflects S&P 500 naturally
    featureWeights: {
        totalReturn: 1.0,
        halfDiff: 1.0,
        priceRange: 1.0,
        meanAbsChg: 1.0,
        maxDrawdown: 1.0,
        lastNTrend: 1.0,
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

    // === NORMALIZATION RANGES ===
    // Calibrated to S&P 500 monthly (25-day) distributions
    normalizationRanges: {
        totalReturn: [-0.25, 0.35],      // Monthly returns typically -25% to +35%
        halfDiff: [-0.03, 0.03],         // Convexity measure
        priceRange: [0.05, 0.40],        // Price range as fraction
        meanAbsChg: [0.005, 0.04],       // Mean absolute daily change
        maxDrawdown: [0.00, 0.30],       // Monthly drawdowns
        lastNTrend: [-0.02, 0.02],       // Trend in last 5 days
        vol: [0.005, 0.04],              // Daily volatility
        numDirectionChanges: [5, 20],    // Sign changes
        numPeaks: [2, 12],               // Local maxima
        numTroughs: [2, 12],             // Local minima
        maxPosition: [0, 1],             // When max occurs
        minPosition: [0, 1],             // When min occurs
        belowStartDays: [0, 20],         // Days below start
        largestDrop: [-0.06, 0],         // Largest single drop
        largestGain: [0, 0.06]           // Largest single gain
    },

    // === POOL DIVERSITY TARGETS ===
    // Based on S&P 500 empirical distribution
    diversityTargets: {
        totalReturn: { min: -0.20, max: 0.30, targetMean: 0.05, targetStd: 0.10 },
        maxDrawdown: { max: 0.25, targetMean: 0.08, targetStd: 0.05 },
        volatility: { min: 0.008, max: 0.035, targetMean: 0.018, targetStd: 0.008 }
    },

    // === FILTERING THRESHOLDS ===
    filters: {
        totalReturn: { min: -0.30, max: 0.40 },
        maxDrawdown: { max: 0.35 },
        priceRange: { min: 0.05 }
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
        average: '#8b5cf6',
        sp500: '#f59e0b',
        range: 'rgba(37, 99, 235, 0.15)',
        confidence: 'rgba(37, 99, 235, 0.08)'
    },

    // === FEATURE DESCRIPTIONS WITH LITERATURE REFERENCES ===
    featureDescriptions: {
        totalReturn: {
            name: 'Total Return',
            description: 'Cumulative return over the period',
            formula: '(P_end / P_start) - 1',
            literature: 'Fundamental metric in all finance studies',
            sp500Benchmark: '~0.8% monthly average'
        },
        halfDiff: {
            name: 'Convexity (Half Difference)',
            description: 'Difference between 2nd half and 1st half average returns',
            formula: 'mean(returns[n/2:]) - mean(returns[:n/2])',
            literature: 'Grosshans & Zeisberger (2018): Down-then-up paths increase investment',
            sp500Benchmark: 'Near zero on average, ±3% typical range'
        },
        priceRange: {
            name: 'Price Range',
            description: 'Maximum minus minimum price',
            formula: 'max(prices) - min(prices)',
            literature: 'Duxbury & Summers (2018): Range perception affects volatility judgment',
            sp500Benchmark: '~15% typical monthly range'
        },
        meanAbsChg: {
            name: 'Mean Absolute Change',
            description: 'Average absolute price change per period',
            formula: 'mean(|P_t - P_{t-1}|)',
            literature: 'Duxbury & Summers (2018): STRONGEST predictor of perceived volatility',
            sp500Benchmark: '~1.2% daily'
        },
        maxDrawdown: {
            name: 'Maximum Drawdown',
            description: 'Largest peak-to-trough decline',
            formula: 'max((peak - price) / peak)',
            literature: 'Borsboom & Zeisberger (2020): Crashes strongly affect perception',
            sp500Benchmark: '~14% average annual, ~5% monthly'
        },
        lastNTrend: {
            name: 'Recency Trend',
            description: 'Mean return over last N periods',
            formula: 'mean(returns[-N:])',
            literature: 'Nolte & Schneider (2018): Recent performance weighted heavily',
            sp500Benchmark: 'Varies, recent trends persist ~2-3 days'
        },
        vol: {
            name: 'Volatility',
            description: 'Standard deviation of returns',
            formula: 'std(returns)',
            literature: 'Standard risk measure',
            sp500Benchmark: '~1.2% daily, ~4.5% monthly'
        },
        numDirectionChanges: {
            name: 'Direction Changes',
            description: 'Number of sign reversals in returns',
            formula: 'count(sign(r_t) ≠ sign(r_{t-1}))',
            literature: 'Related to perceived choppiness',
            sp500Benchmark: '~10-12 per 25 days'
        },
        numPeaks: {
            name: 'Number of Peaks',
            description: 'Count of local maxima in price path',
            formula: 'count(P_t > P_{t-1} and P_t > P_{t+1})',
            literature: 'Borsboom & Zeisberger (2020): Peak timing matters',
            sp500Benchmark: '~5-8 per month'
        },
        numTroughs: {
            name: 'Number of Troughs',
            description: 'Count of local minima in price path',
            formula: 'count(P_t < P_{t-1} and P_t < P_{t+1})',
            literature: 'Borsboom & Zeisberger (2020): Trough timing matters',
            sp500Benchmark: '~5-8 per month'
        },
        maxPosition: {
            name: 'Maximum Position',
            description: 'When the highest price occurs (0=start, 1=end)',
            formula: 'argmax(prices) / (n-1)',
            literature: 'Borsboom & Zeisberger (2020): End-high paths preferred',
            sp500Benchmark: 'Uniform distribution theoretically'
        },
        minPosition: {
            name: 'Minimum Position',
            description: 'When the lowest price occurs (0=start, 1=end)',
            formula: 'argmin(prices) / (n-1)',
            literature: 'Borsboom & Zeisberger (2020): Early lows preferred',
            sp500Benchmark: 'Uniform distribution theoretically'
        },
        belowStartDays: {
            name: 'Days Below Start',
            description: 'Number of periods where price is below starting price',
            formula: 'count(P_t < P_0)',
            literature: 'Nolte & Schneider (2018): Loss focus - time in red matters',
            sp500Benchmark: '~40% of days typically'
        },
        largestDrop: {
            name: 'Largest Single Drop',
            description: 'Most negative single-period return',
            formula: 'min(returns)',
            literature: 'Borsboom & Zeisberger (2020): Extreme moves salient',
            sp500Benchmark: '~-3% typical worst day per month'
        },
        largestGain: {
            name: 'Largest Single Gain',
            description: 'Most positive single-period return',
            formula: 'max(returns)',
            literature: 'Borsboom & Zeisberger (2020): Extreme moves salient',
            sp500Benchmark: '~+3% typical best day per month'
        }
    },

    // === LITERATURE REFERENCES ===
    literature: {
        zeisberger2017: {
            authors: 'Zeisberger, S.',
            year: 2017,
            title: 'Do people care about loss probabilities?',
            journal: 'Working Paper',
            contribution: 'Price path generation process with discrete return magnitudes'
        },
        nolteSchneider2018: {
            authors: 'Nolte, I., & Schneider, S.',
            year: 2018,
            title: 'How price path characteristics shape investment behavior',
            journal: 'Journal of Economic Behavior & Organization',
            contribution: 'Recency effects, focal price levels, loss focus, amplitude sensitivity'
        },
        duxburySummers2018: {
            authors: 'Duxbury, D., & Summers, B.',
            year: 2018,
            title: 'On perceptions of risk and return: A behavioural approach',
            journal: 'Review of Behavioral Finance',
            contribution: 'Mean absolute change as strongest volatility predictor'
        },
        grosshansZeisberger2018: {
            authors: 'Grosshans, D., & Zeisberger, S.',
            year: 2018,
            title: 'All\'s well that ends well? On the importance of how returns are achieved',
            journal: 'Journal of Banking & Finance',
            contribution: 'Convexity effect: down-then-up paths increase investment'
        },
        borsboomZeisberger2020: {
            authors: 'Borsboom, C., & Zeisberger, S.',
            year: 2020,
            title: 'What makes an investment risky? An analysis of price path characteristics',
            journal: 'Journal of Economic Behavior & Organization',
            contribution: 'Importance of highs, lows, crashes, and their timing'
        }
    }
};
