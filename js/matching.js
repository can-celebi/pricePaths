/**
 * matching.js - P1/P2 matching algorithm with configurable strictness
 */

const Matching = {
    /**
     * Process a single base to find P1 and P2
     * @param {Array} baseReturns - Original returns
     * @param {number} numCandidates - Number of permutations to try
     * @param {function} rng - Random number generator
     * @param {number} returnNoisePercent - Noise to add to P2 total return
     * @param {number} matchStrictness - 0=loose (more variety), 1=strict (more similar)
     */
    processBase: function(baseReturns, numCandidates, rng, returnNoisePercent = 2.5, matchStrictness = 0.5) {
        const candidates = [];
        
        // Generate candidate permutations
        for (let i = 0; i < numCandidates; i++) {
            const perm = Utils.shuffle(Utils.range(baseReturns.length), rng);
            const orderedReturns = perm.map(idx => baseReturns[idx]);
            const prices = Prices.fromReturns(orderedReturns);
            const features = Features.calculate(prices, orderedReturns);
            
            candidates.push({
                permutation: perm,
                orderedReturns,
                prices,
                features
            });
        }
        
        // Select P1 (first candidate that passes filters, or first if none pass)
        let p1 = null;
        let p1Index = -1;
        for (let i = 0; i < candidates.length; i++) {
            if (Features.passesFilters(candidates[i].features)) {
                p1 = candidates[i];
                p1Index = i;
                break;
            }
        }
        if (!p1) {
            p1 = candidates[0];
            p1Index = 0;
        }
        
        // Calculate distance thresholds based on strictness
        // strictness 0 = allow distance 0.05-0.50 (loose, more variety)
        // strictness 1 = allow distance 0.01-0.15 (strict, very similar)
        const minDist = 0.01 + (1 - matchStrictness) * 0.04;  // 0.01 to 0.05
        const maxDist = 0.15 + (1 - matchStrictness) * 0.35;  // 0.15 to 0.50
        
        // Find P2 (best match within distance bounds)
        let bestP2 = null;
        let bestDistance = Infinity;
        let bestValidDistance = Infinity;
        
        for (let i = 0; i < candidates.length; i++) {
            if (i === p1Index) continue;
            if (this.permutationsSimilar(p1.permutation, candidates[i].permutation)) continue;
            
            const dist = Features.distance(p1.features, candidates[i].features);
            
            // Track best within valid range
            if (dist >= minDist && dist <= maxDist && dist < bestValidDistance) {
                bestValidDistance = dist;
                bestP2 = candidates[i];
            }
            
            // Also track absolute best as fallback
            if (dist < bestDistance && dist >= 0.01) {
                bestDistance = dist;
                if (!bestP2) bestP2 = candidates[i];
            }
        }
        
        // Fallback if no good match found
        if (!bestP2) {
            for (let i = 0; i < candidates.length; i++) {
                if (i !== p1Index) {
                    bestP2 = candidates[i];
                    bestValidDistance = Features.distance(p1.features, candidates[i].features);
                    break;
                }
            }
        }
        
        const finalDistance = bestValidDistance < Infinity ? bestValidDistance : bestDistance;
        
        // Add noise to P2 returns
        const noiseRange = returnNoisePercent / 100;
        const noise = (rng() * 2 - 1) * noiseRange;
        const noisedReturns = this.addReturnNoise(bestP2.orderedReturns, noise, rng);
        const noisedPrices = Prices.fromReturns(noisedReturns);
        const noisedFeatures = Features.calculate(noisedPrices, noisedReturns);
        
        return {
            p1,
            p2: {
                permutation: bestP2.permutation,
                orderedReturns: noisedReturns,
                prices: noisedPrices,
                features: noisedFeatures
            },
            returnNoise: noise,
            matchDistance: finalDistance,
            strictnessUsed: matchStrictness,
            distanceBounds: { min: minDist, max: maxDist }
        };
    },

    /**
     * Add small noise to returns
     */
    addReturnNoise: function(returns, targetNoise, rng) {
        const n = returns.length;
        const noisePerPeriod = targetNoise / n;
        return returns.map(r => r + noisePerPeriod * (0.8 + rng() * 0.4));
    },

    /**
     * Check if two permutations are too similar
     */
    permutationsSimilar: function(perm1, perm2) {
        let matches = 0;
        for (let i = 0; i < perm1.length; i++) {
            if (perm1[i] === perm2[i]) matches++;
        }
        return matches > perm1.length * 0.7;
    },

    /**
     * Compute pool-level statistics
     */
    computePoolStatistics: function(pool) {
        const stats = {
            poolSize: pool.length,
            matchDistance: {},
            returnNoise: {},
            features: {}
        };
        
        // Match distance stats
        const distances = pool.map(b => b.matchDistance);
        stats.matchDistance = {
            mean: Utils.mean(distances),
            std: Utils.std(distances),
            min: Utils.min(distances),
            max: Utils.max(distances),
            p10: Utils.percentile(distances, 10),
            p90: Utils.percentile(distances, 90)
        };
        
        // Return noise stats
        const noises = pool.map(b => b.P2.returnNoise || 0);
        stats.returnNoise = {
            mean: Utils.mean(noises),
            std: Utils.std(noises)
        };
        
        // Feature statistics
        const featureNames = Features.getAllNames();
        for (const fname of featureNames) {
            const p1Values = pool.map(b => b.P1.features[fname]);
            const p2Values = pool.map(b => b.P2.features[fname]);
            const diffs = pool.map(b => Math.abs(b.P1.features[fname] - b.P2.features[fname]));
            
            stats.features[fname] = {
                p1: {
                    mean: Utils.mean(p1Values),
                    std: Utils.std(p1Values),
                    min: Utils.min(p1Values),
                    max: Utils.max(p1Values),
                    p10: Utils.percentile(p1Values, 10),
                    p90: Utils.percentile(p1Values, 90)
                },
                p2: {
                    mean: Utils.mean(p2Values),
                    std: Utils.std(p2Values)
                },
                diff: {
                    mean: Utils.mean(diffs),
                    std: Utils.std(diffs),
                    max: Utils.max(diffs)
                }
            };
        }
        
        return stats;
    }
};
