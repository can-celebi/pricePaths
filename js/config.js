/**
 * config.js - Complete configuration for Price Path Generator
 * 
 * IMPORTANT: Each period represents ONE MONTH of trading.
 * The Zeisberger process generates monthly returns.
 * 
 * S&P 500 MONTHLY BENCHMARKS (1950-2023):
 * - Monthly return: Mean ~0.8%, SD ~4.2%
 * - Prob(positive month): ~60%
 * - Average monthly max drawdown: ~5%
 * - Monthly volatility: ~4.2%
 */

const Config = {
    // === ZEISBERGER PROCESS PARAMETERS (FIXED - DO NOT MODIFY) ===
    zeisberger: {
        magnitudes: [0.01, 0.03, 0.05],  // 1%, 3%, 5% monthly return magnitudes
        weights: [0.50, 0.35, 0.15]       // Probability weights
    },

    recency: { lastN: 5 },

    matching: {
        returnNoisePercent: 2.5,
        minMatchDistance: 0.03,
        maxMatchDistance: 0.50
    },

    // === S&P 500 MONTHLY BENCHMARKS (1950-2023) ===
    sp500Monthly: {
        totalReturn: { mean: 0.008, std: 0.042, min: -0.20, max: 0.15 },
        volatility: { mean: 0.020, std: 0.008 },  // SD of returns within period
        maxDrawdown: { mean: 0.05, std: 0.04 },
        probPositive: 0.60,
        meanAbsChg: { mean: 0.010, std: 0.005 },
        halfDiff: { mean: 0.0, std: 0.02 },
        priceRange: { mean: 0.08, std: 0.04 }
    },

    // === POOL DIVERSITY TARGETS (adjustable) ===
    diversityTargets: {
        totalReturn: { targetMean: 0.008, targetStd: 0.042, min: -0.25, max: 0.30 },
        volatility: { targetMean: 0.020, targetStd: 0.008, min: 0.005, max: 0.05 },
        maxDrawdown: { targetMean: 0.05, targetStd: 0.04, min: 0.0, max: 0.25 },
        halfDiff: { targetMean: 0.0, targetStd: 0.02, min: -0.05, max: 0.05 },
        priceRange: { targetMean: 0.08, targetStd: 0.04, min: 0.03, max: 0.25 },
        meanAbsChg: { targetMean: 0.010, targetStd: 0.005, min: 0.003, max: 0.03 }
    },

    featureWeights: {
        totalReturn: 1.0, halfDiff: 1.0, priceRange: 1.0, meanAbsChg: 1.0,
        maxDrawdown: 1.0, lastNTrend: 1.0, vol: 1.0, numDirectionChanges: 1.0,
        numPeaks: 1.0, numTroughs: 1.0, maxPosition: 1.0, minPosition: 1.0,
        belowStartDays: 1.0, largestDrop: 1.0, largestGain: 1.0
    },

    normalizationRanges: {
        totalReturn: [-0.30, 0.35], halfDiff: [-0.05, 0.05], priceRange: [0.03, 0.30],
        meanAbsChg: [0.003, 0.03], maxDrawdown: [0.00, 0.25], lastNTrend: [-0.03, 0.03],
        vol: [0.005, 0.04], numDirectionChanges: [3, 20], numPeaks: [1, 12],
        numTroughs: [1, 12], maxPosition: [0, 1], minPosition: [0, 1],
        belowStartDays: [0, 20], largestDrop: [-0.08, 0], largestGain: [0, 0.08]
    },

    filters: {
        totalReturn: { min: -0.35, max: 0.45 },
        maxDrawdown: { max: 0.40 },
        priceRange: { min: 0.02 }
    },

    colors: {
        p1: '#2563eb', p2: '#dc2626', grid: '#e5e7eb', axis: '#374151',
        text: '#6b7280', positive: '#10b981', negative: '#ef4444',
        average: '#8b5cf6', sp500: '#f59e0b',
        range: 'rgba(37, 99, 235, 0.15)', confidence: 'rgba(37, 99, 235, 0.08)'
    },

    featureDescriptions: {
        totalReturn: { name: 'Total Return', description: 'Cumulative return over all periods', formula: '(P_end / P_start) - 1', literature: 'Fundamental metric', sp500Monthly: 'Mean: 0.8%, SD: 4.2%' },
        halfDiff: { name: 'Convexity', description: '2nd half minus 1st half mean return. Positive = down-then-up.', formula: 'mean(r[n/2:]) - mean(r[:n/2])', literature: 'Grosshans & Zeisberger (2018)', sp500Monthly: 'Mean: ~0%' },
        priceRange: { name: 'Price Range', description: 'Max minus min price', formula: 'max(P) - min(P)', literature: 'Related to perceived volatility', sp500Monthly: 'Mean: ~8%' },
        meanAbsChg: { name: 'Mean Abs Change', description: 'STRONGEST volatility predictor', formula: 'mean(|ΔP|)', literature: 'Duxbury & Summers (2018)', sp500Monthly: 'Mean: ~1%' },
        maxDrawdown: { name: 'Max Drawdown', description: 'Largest peak-to-trough decline', formula: 'max((peak-P)/peak)', literature: 'Borsboom & Zeisberger (2020)', sp500Monthly: 'Mean: ~5%' },
        lastNTrend: { name: 'Recency Trend', description: 'Mean of last N returns', formula: 'mean(r[-N:])', literature: 'Nolte & Schneider (2018)', sp500Monthly: 'Varies' },
        vol: { name: 'Volatility', description: 'SD of returns', formula: 'std(r)', literature: 'Standard risk measure', sp500Monthly: '~2% per period' },
        numDirectionChanges: { name: 'Direction Changes', description: 'Sign reversals', formula: 'count(sign changes)', literature: 'Choppiness indicator', sp500Monthly: '~10-12' },
        numPeaks: { name: 'Peaks', description: 'Local maxima count', formula: 'count(local max)', literature: 'Borsboom & Zeisberger (2020)', sp500Monthly: '~5-8' },
        numTroughs: { name: 'Troughs', description: 'Local minima count', formula: 'count(local min)', literature: 'Borsboom & Zeisberger (2020)', sp500Monthly: '~5-8' },
        maxPosition: { name: 'Max Position', description: 'When max occurs (0-1)', formula: 'argmax(P)/(n-1)', literature: 'Borsboom & Zeisberger (2020)', sp500Monthly: 'Uniform' },
        minPosition: { name: 'Min Position', description: 'When min occurs (0-1)', formula: 'argmin(P)/(n-1)', literature: 'Borsboom & Zeisberger (2020)', sp500Monthly: 'Uniform' },
        belowStartDays: { name: 'Below Start', description: 'Periods below start price', formula: 'count(P<P₀)', literature: 'Nolte & Schneider (2018)', sp500Monthly: '~40%' },
        largestDrop: { name: 'Largest Drop', description: 'Worst single return', formula: 'min(r)', literature: 'Extreme moves salient', sp500Monthly: '~-3%' },
        largestGain: { name: 'Largest Gain', description: 'Best single return', formula: 'max(r)', literature: 'Extreme moves salient', sp500Monthly: '~+3%' }
    },

    // === VERIFIED LITERATURE REFERENCES ===
    literature: {
        zeisberger2022: {
            authors: 'Zeisberger, S.',
            year: 2022,
            title: 'Do People Care about Loss Probabilities?',
            journal: 'Journal of Risk and Uncertainty',
            volume: '65(2), 185-213',
            doi: '10.1007/s11166-022-09391-y',
            url: 'https://link.springer.com/article/10.1007/s11166-022-09391-y',
            contribution: 'Basis for the Zeisberger return generation process with discrete magnitudes'
        },
        borsboomZeisberger2020: {
            authors: 'Borsboom, C. & Zeisberger, S.',
            year: 2020,
            title: 'What Makes an Investment Risky? An Analysis of Price Path Characteristics',
            journal: 'Journal of Economic Behavior & Organization',
            volume: '169, 92-125',
            doi: '10.1016/j.jebo.2019.11.002',
            url: 'https://doi.org/10.1016/j.jebo.2019.11.002',
            contribution: 'How peaks, troughs, crashes, and timing affect risk perception'
        },
        grosshansZeisberger2018: {
            authors: 'Grosshans, D. & Zeisberger, S.',
            year: 2018,
            title: "All's Well That Ends Well? On the Importance of How Returns Are Achieved",
            journal: 'Journal of Banking & Finance',
            volume: '87, 397-410',
            doi: '10.1016/j.jbankfin.2017.09.021',
            url: 'https://doi.org/10.1016/j.jbankfin.2017.09.021',
            contribution: 'Down-then-up patterns (convexity) increase investment propensity'
        },
        nolteSchneider2018: {
            authors: 'Nolte, S. & Schneider, J.C.',
            year: 2018,
            title: 'How Price Path Characteristics Shape Investment Behavior',
            journal: 'Journal of Economic Behavior & Organization',
            volume: '154, 33-59',
            doi: '10.1016/j.jebo.2018.07.018',
            url: 'https://doi.org/10.1016/j.jebo.2018.07.018',
            contribution: 'Recency focus, focal prices, loss focus, amplitude-based risk'
        },
        duxburySummers2018: {
            authors: 'Duxbury, D. & Summers, B.',
            year: 2018,
            title: 'On Perceptions of Financial Volatility in Price Sequences',
            journal: 'The European Journal of Finance',
            volume: '24(7-8), 521-543',
            doi: '10.1080/1351847X.2017.1282882',
            url: 'https://doi.org/10.1080/1351847X.2017.1282882',
            contribution: 'Mean absolute change is STRONGEST volatility predictor'
        }
    }
};
