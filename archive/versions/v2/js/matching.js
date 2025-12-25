/**
 * matching.js - P1/P2 matching algorithm with return noise
 */

const Matching = {
    /**
     * Process a single base to find P1 and P2
     * P2 gets slight return noise (±2.5%) so total return differs
     */
    processBase: function(baseReturns, numCandidates, rng, returnNoisePercent = 2.5) {
        const candidates = [];
        
        // Generate candidate permutations
        for (let i = 0; i < numCandidates; i++) {
            const perm = Utils.shuffle(Utils.range(baseReturns.length), rng);
            const orderedReturns = perm.map(idx => baseReturns[idx]);
            const prices = Prices.fromReturns(orderedReturns);
            const features = Features.calculate(prices, orderedReturns);
            
            candidates.push({
                permutation: perm,
                orderedReturns: orderedReturns,
                prices: prices,
                features: features
            });
        }
        
        // Select P1 (first candidate that passes filters)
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
        
        // Find P2 (closest to P1 in feature space, different permutation)
        let bestP2 = null;
        let bestDistance = Infinity;
        
        for (let i = 0; i < candidates.length; i++) {
            if (i === p1Index) continue;
            if (this.permutationsSimilar(p1.permutation, candidates[i].permutation)) continue;
            
            const dist = Features.distance(p1.features, candidates[i].features);
            
            // Prefer matches that aren't too similar (prevent obvious duplicates)
            const minDist = Config.matching?.minMatchDistance || 0.03;
            if (dist >= minDist && dist < bestDistance) {
                bestDistance = dist;
                bestP2 = candidates[i];
            }
        }
        
        // Fallback if no good match found
        if (!bestP2) {
            for (let i = 0; i < candidates.length; i++) {
                if (i !== p1Index) {
                    bestP2 = candidates[i];
                    bestDistance = Features.distance(p1.features, candidates[i].features);
                    break;
                }
            }
        }
        
        // Add noise to P2 returns so total return differs by ±returnNoisePercent
        const noiseRange = returnNoisePercent / 100;
        const noise = (rng() * 2 - 1) * noiseRange; // Random between -noiseRange and +noiseRange
        const noisedReturns = this.addReturnNoise(bestP2.orderedReturns, noise, rng);
        const noisedPrices = Prices.fromReturns(noisedReturns);
        const noisedFeatures = Features.calculate(noisedPrices, noisedReturns);
        
        return {
            p1: p1,
            p2: {
                permutation: bestP2.permutation,
                orderedReturns: noisedReturns,
                prices: noisedPrices,
                features: noisedFeatures
            },
            returnNoise: noise,
            matchDistance: bestDistance
        };
    },

    /**
     * Add small noise to returns to change total return
     */
    addReturnNoise: function(returns, targetNoise, rng) {
        // Distribute noise across returns proportionally
        const n = returns.length;
        const noisePerPeriod = targetNoise / n;
        
        return returns.map(r => {
            // Add small random variation around the target noise
            const periodNoise = noisePerPeriod * (0.8 + rng() * 0.4);
            return r + periodNoise;
        });
    },

    /**
     * Check if two permutations are too similar
     */
    permutationsSimilar: function(perm1, perm2) {
        let matches = 0;
        for (let i = 0; i < perm1.length; i++) {
            if (perm1[i] === perm2[i]) matches++;
        }
        return matches > perm1.length * 0.7; // 70% threshold
    },

    /**
     * Compute pool-level statistics
     */
    computePoolStatistics: function(pool) {
        const stats = {
            poolSize: pool.length,
            matchDistance: { mean: 0, std: 0, min: Infinity, max: -Infinity },
            returnNoise: { mean: 0, std: 0 },
            features: {}
        };
        
        // Match distance stats
        const distances = pool.map(b => b.matchDistance);
        stats.matchDistance.mean = Utils.mean(distances);
        stats.matchDistance.std = Utils.std(distances);
        stats.matchDistance.min = Utils.min(distances);
        stats.matchDistance.max = Utils.max(distances);
        
        // Return noise stats
        const noises = pool.map(b => b.P2.returnNoise || 0);
        stats.returnNoise.mean = Utils.mean(noises);
        stats.returnNoise.std = Utils.std(noises);
        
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
