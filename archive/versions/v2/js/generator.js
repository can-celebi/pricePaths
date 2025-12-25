/**
 * generator.js - Main generation orchestration with S&P 500 calibration
 */

const Generator = {
    /**
     * Generate complete experiment data
     */
    generate: async function(config, progressCallback) {
        const rng = Utils.createRNG(config.seed);
        
        // Step 1: Generate diverse base returns
        progressCallback(0, 'Generating diverse base returns...');
        const candidateBases = [];
        const targetPoolSize = config.poolSize;
        
        // Generate extra candidates for diversity selection
        for (let i = 0; i < targetPoolSize * 5; i++) {
            const base = Returns.generateBase(config.periods, config.pUp, rng);
            const prices = Prices.fromReturns(base);
            const features = Features.calculate(prices, base);
            
            if (Features.passesFilters(features)) {
                candidateBases.push({ returns: base, prices: prices, features: features });
            }
        }
        
        // Step 2: Select diverse subset matching S&P 500 characteristics
        progressCallback(0.1, 'Selecting diverse pool matching S&P 500 characteristics...');
        const selectedBases = this.selectDiversePool(candidateBases, targetPoolSize, rng);
        
        // Step 3: Process pool - find P1/P2 pairs with return noise
        const pool = [];
        for (let i = 0; i < selectedBases.length; i++) {
            const progress = 0.15 + (i / selectedBases.length) * 0.65;
            progressCallback(progress, `Processing base ${i + 1}/${selectedBases.length}`);
            
            const result = Matching.processBase(
                selectedBases[i].returns, 
                config.candidatesPerBase, 
                rng,
                config.returnNoisePercent || Config.matching.returnNoisePercent
            );
            
            pool.push({
                id: Utils.generateId('B', i + 1),
                returns: selectedBases[i].returns,
                totalReturn: result.p1.features.totalReturn,
                P1: {
                    permutation: result.p1.permutation,
                    orderedReturns: result.p1.orderedReturns,
                    prices: result.p1.prices,
                    features: result.p1.features
                },
                P2: {
                    permutation: result.p2.permutation,
                    orderedReturns: result.p2.orderedReturns,
                    prices: result.p2.prices,
                    features: result.p2.features,
                    returnNoise: result.returnNoise
                },
                matchDistance: result.matchDistance
            });
        }
        
        // Step 4: Create subject assignments
        progressCallback(0.85, 'Creating subject assignments...');
        const subjects = this.createSubjectAssignments(pool, config.numSubjects, config.tasksPerBlock, rng);
        
        // Step 5: Compute statistics including S&P 500 comparison
        progressCallback(0.95, 'Computing statistics and S&P 500 comparison...');
        const poolStatistics = Matching.computePoolStatistics(pool);
        const subjectStatistics = this.computeSubjectStatistics(subjects, pool);
        const sp500Comparison = this.computeSP500Comparison(pool);
        
        progressCallback(1.0, 'Complete!');
        
        return {
            metadata: {
                generated: new Date().toISOString(),
                version: '2.1',
                config: config
            },
            pool: pool,
            subjects: subjects,
            poolStatistics: poolStatistics,
            subjectStatistics: subjectStatistics,
            sp500Comparison: sp500Comparison
        };
    },

    /**
     * Select diverse pool matching S&P 500 characteristics
     */
    selectDiversePool: function(candidates, targetSize, rng) {
        if (candidates.length <= targetSize) {
            return candidates;
        }
        
        const selected = [];
        const remaining = candidates.slice();
        
        // Stratified selection based on total return
        const returnBins = 5;
        const sortedByReturn = remaining.slice().sort((a, b) => 
            a.features.totalReturn - b.features.totalReturn
        );
        
        const perBin = Math.floor(targetSize / returnBins);
        const binSize = Math.floor(sortedByReturn.length / returnBins);
        
        for (let bin = 0; bin < returnBins; bin++) {
            const binStart = bin * binSize;
            const binEnd = bin === returnBins - 1 ? sortedByReturn.length : (bin + 1) * binSize;
            const binCandidates = sortedByReturn.slice(binStart, binEnd);
            
            // Randomly select from each bin
            const shuffled = Utils.shuffle(binCandidates.map((_, i) => i), rng);
            for (let j = 0; j < Math.min(perBin, shuffled.length) && selected.length < targetSize; j++) {
                selected.push(binCandidates[shuffled[j]]);
            }
        }
        
        // Fill remainder randomly if needed
        while (selected.length < targetSize && remaining.length > 0) {
            const idx = Math.floor(rng() * remaining.length);
            if (!selected.includes(remaining[idx])) {
                selected.push(remaining[idx]);
            }
            remaining.splice(idx, 1);
        }
        
        return selected.slice(0, targetSize);
    },

    /**
     * Create subject assignments
     */
    createSubjectAssignments: function(pool, numSubjects, tasksPerBlock, rng) {
        const subjects = [];
        const poolIndices = Utils.range(pool.length);
        
        for (let i = 0; i < numSubjects; i++) {
            const shuffled = Utils.shuffle(poolIndices, rng);
            const assignedIndices = shuffled.slice(0, tasksPerBlock);
            const assignedBases = assignedIndices.map(idx => pool[idx].id);
            
            const preOrder = Utils.shuffle(Utils.range(tasksPerBlock), rng);
            const postOrder = Utils.shuffle(Utils.range(tasksPerBlock), rng);
            
            subjects.push({
                subjectId: Utils.generateId('S', i + 1),
                assignedBases: assignedBases,
                baseIndices: assignedIndices,
                preTaskOrder: preOrder,
                postTaskOrder: postOrder
            });
        }
        
        return subjects;
    },

    /**
     * Compute subject-level statistics
     */
    computeSubjectStatistics: function(subjects, pool) {
        const stats = {
            numSubjects: subjects.length,
            tasksPerSubject: subjects[0]?.assignedBases.length || 0,
            baseUsage: {},
            returnDistribution: { preMean: [], postMean: [] }
        };
        
        for (const base of pool) stats.baseUsage[base.id] = 0;
        
        for (const subject of subjects) {
            for (const baseId of subject.assignedBases) stats.baseUsage[baseId]++;
            
            let preSum = 0, postSum = 0;
            for (const idx of subject.baseIndices) {
                preSum += pool[idx].P1.features.totalReturn;
                postSum += pool[idx].P2.features.totalReturn;
            }
            
            const n = subject.baseIndices.length;
            stats.returnDistribution.preMean.push(preSum / n);
            stats.returnDistribution.postMean.push(postSum / n);
        }
        
        stats.returnDistribution.preStats = {
            mean: Utils.mean(stats.returnDistribution.preMean),
            std: Utils.std(stats.returnDistribution.preMean),
            min: Utils.min(stats.returnDistribution.preMean),
            max: Utils.max(stats.returnDistribution.preMean)
        };
        stats.returnDistribution.postStats = {
            mean: Utils.mean(stats.returnDistribution.postMean),
            std: Utils.std(stats.returnDistribution.postMean),
            min: Utils.min(stats.returnDistribution.postMean),
            max: Utils.max(stats.returnDistribution.postMean)
        };
        
        return stats;
    },

    /**
     * Compare pool statistics to S&P 500 benchmarks
     */
    computeSP500Comparison: function(pool) {
        const benchmarks = Config.sp500Benchmarks.monthly;
        
        // Pool statistics
        const p1Returns = pool.map(b => b.P1.features.totalReturn);
        const p1Vols = pool.map(b => b.P1.features.vol);
        const p1Drawdowns = pool.map(b => b.P1.features.maxDrawdown);
        
        return {
            totalReturn: {
                pool: { mean: Utils.mean(p1Returns), std: Utils.std(p1Returns) },
                sp500: { mean: benchmarks.expectedReturn, description: '~0.8% monthly' },
                match: Math.abs(Utils.mean(p1Returns) - benchmarks.expectedReturn) < 0.05 ? 'Good' : 'Differs'
            },
            volatility: {
                pool: { mean: Utils.mean(p1Vols), std: Utils.std(p1Vols) },
                sp500: { mean: benchmarks.volatility, description: '~4.5% monthly' },
                match: Math.abs(Utils.mean(p1Vols) - benchmarks.volatility) < 0.02 ? 'Good' : 'Differs'
            },
            maxDrawdown: {
                pool: { mean: Utils.mean(p1Drawdowns), std: Utils.std(p1Drawdowns) },
                sp500: { mean: benchmarks.avgDrawdown, description: '~5% monthly average' },
                match: Math.abs(Utils.mean(p1Drawdowns) - benchmarks.avgDrawdown) < 0.03 ? 'Good' : 'Differs'
            },
            probPositive: {
                pool: p1Returns.filter(r => r > 0).length / p1Returns.length,
                sp500: benchmarks.probPositive,
                match: Math.abs(p1Returns.filter(r => r > 0).length / p1Returns.length - benchmarks.probPositive) < 0.1 ? 'Good' : 'Differs'
            }
        };
    },

    /**
     * Get pre-task data for a subject
     */
    getPreTasks: function(subject, pool) {
        const tasks = [];
        for (let i = 0; i < subject.preTaskOrder.length; i++) {
            const taskIdx = subject.preTaskOrder[i];
            const baseIdx = subject.baseIndices[taskIdx];
            const base = pool[baseIdx];
            
            tasks.push({
                taskNumber: i + 1,
                baseId: base.id,
                baseIndex: baseIdx,
                variation: 'P1',
                prices: base.P1.prices,
                returns: base.P1.orderedReturns,
                features: base.P1.features,
                totalReturn: base.P1.features.totalReturn
            });
        }
        return tasks;
    },

    /**
     * Get post-task data for a subject
     */
    getPostTasks: function(subject, pool) {
        const tasks = [];
        for (let i = 0; i < subject.postTaskOrder.length; i++) {
            const taskIdx = subject.postTaskOrder[i];
            const baseIdx = subject.baseIndices[taskIdx];
            const base = pool[baseIdx];
            
            tasks.push({
                taskNumber: i + 1,
                baseId: base.id,
                baseIndex: baseIdx,
                variation: 'P2',
                prices: base.P2.prices,
                returns: base.P2.orderedReturns,
                features: base.P2.features,
                totalReturn: base.P2.features.totalReturn
            });
        }
        return tasks;
    },

    /**
     * Get 10 representative samples from pool
     */
    getRepresentativeSamples: function(pool) {
        if (pool.length <= 10) return pool;
        
        // Sort by total return and pick evenly spaced
        const sorted = pool.slice().sort((a, b) => 
            a.P1.features.totalReturn - b.P1.features.totalReturn
        );
        
        const samples = [];
        const step = (sorted.length - 1) / 9;
        for (let i = 0; i < 10; i++) {
            samples.push(sorted[Math.round(i * step)]);
        }
        return samples;
    }
};
