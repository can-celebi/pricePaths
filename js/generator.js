/**
 * generator.js - Main generation orchestration with S&P 500 calibration
 */

const Generator = {
    /**
     * Generate complete experiment data
     */
    generate: async function(config, progressCallback) {
        const startTime = Date.now();
        const rng = Utils.createRNG(config.seed);
        
        // STEP 1: Generate many candidate bases
        progressCallback(0.02, 'Step 1/6: Initializing random number generator...');
        await this.sleep(50);
        
        progressCallback(0.05, 'Step 2/6: Generating candidate bases...');
        const candidateBases = [];
        const candidateTarget = config.poolSize * 10;  // Generate 10x candidates for selection
        
        for (let i = 0; i < candidateTarget; i++) {
            if (i % 50 === 0) {
                const pct = 0.05 + (i / candidateTarget) * 0.25;
                progressCallback(pct, `Step 2/6: Generated ${i}/${candidateTarget} candidate bases...`);
                await this.sleep(5);
            }
            
            const base = Returns.generateBase(config.periods, config.pUp, rng);
            const prices = Prices.fromReturns(base);
            const features = Features.calculate(prices, base);
            
            if (Features.passesFilters(features)) {
                candidateBases.push({ returns: base, prices, features });
            }
        }
        
        progressCallback(0.30, `Step 2/6: Generated ${candidateBases.length} valid candidates`);
        await this.sleep(50);
        
        // STEP 2: Select diverse pool matching S&P 500 (or custom targets)
        progressCallback(0.32, 'Step 3/6: Selecting diverse pool to match target distribution...');
        await this.sleep(50);
        
        const targets = config.diversityTargets || Config.diversityTargets;
        const selectedBases = this.selectDiversePool(candidateBases, config.poolSize, targets, rng);
        
        progressCallback(0.40, `Step 3/6: Selected ${selectedBases.length} diverse bases`);
        await this.sleep(50);
        
        // STEP 3: Process pool - find P1/P2 pairs with return noise
        progressCallback(0.42, 'Step 4/6: Creating P1/P2 matched pairs...');
        const pool = [];
        
        for (let i = 0; i < selectedBases.length; i++) {
            const pct = 0.42 + (i / selectedBases.length) * 0.40;
            if (i % 5 === 0) {
                progressCallback(pct, `Step 4/6: Processing base ${i + 1}/${selectedBases.length}...`);
                await this.sleep(10);
            }
            
            const result = Matching.processBase(
                selectedBases[i].returns,
                config.candidatesPerBase,
                rng,
                config.returnNoisePercent || Config.matching.returnNoisePercent,
                config.matchStrictness || 0.5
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
        
        progressCallback(0.82, `Step 4/6: Created ${pool.length} matched pairs`);
        await this.sleep(50);
        
        // STEP 4: Create subject assignments
        progressCallback(0.84, 'Step 5/6: Generating subject assignments...');
        await this.sleep(50);
        
        const subjects = this.createSubjectAssignments(pool, config.numSubjects, config.tasksPerBlock, rng);
        
        progressCallback(0.92, `Step 5/6: Created ${subjects.length} subject assignments`);
        await this.sleep(50);
        
        // STEP 5: Compute statistics
        progressCallback(0.94, 'Step 6/6: Computing statistics and S&P 500 comparison...');
        await this.sleep(50);
        
        const poolStatistics = Matching.computePoolStatistics(pool);
        const subjectStatistics = this.computeSubjectStatistics(subjects, pool);
        const sp500Comparison = this.computeSP500Comparison(pool);
        
        const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
        progressCallback(1.0, `Complete! Generated in ${elapsed}s`);
        
        return {
            metadata: {
                generated: new Date().toISOString(),
                version: '2.2',
                config: config,
                generationTime: elapsed
            },
            pool,
            subjects,
            poolStatistics,
            subjectStatistics,
            sp500Comparison
        };
    },

    sleep: function(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },

    /**
     * Select diverse pool matching target distribution (default: S&P 500)
     */
    selectDiversePool: function(candidates, targetSize, targets, rng) {
        if (candidates.length <= targetSize) {
            return candidates;
        }
        
        // Score each candidate by how well it fits target distribution
        const scored = candidates.map(c => ({
            ...c,
            diversityScore: this.computeDiversityScore(c.features, targets)
        }));
        
        // Use stratified sampling based on total return bins
        const numBins = Math.min(10, Math.ceil(targetSize / 5));
        const sortedByReturn = scored.slice().sort((a, b) => 
            a.features.totalReturn - b.features.totalReturn
        );
        
        const selected = [];
        const perBin = Math.ceil(targetSize / numBins);
        const binSize = Math.floor(sortedByReturn.length / numBins);
        
        for (let bin = 0; bin < numBins && selected.length < targetSize; bin++) {
            const binStart = bin * binSize;
            const binEnd = bin === numBins - 1 ? sortedByReturn.length : (bin + 1) * binSize;
            const binCandidates = sortedByReturn.slice(binStart, binEnd);
            
            // Sort bin by diversity score (lower = better match to targets)
            binCandidates.sort((a, b) => a.diversityScore - b.diversityScore);
            
            // Take best from each bin
            for (let j = 0; j < Math.min(perBin, binCandidates.length) && selected.length < targetSize; j++) {
                selected.push(binCandidates[j]);
            }
        }
        
        return selected;
    },

    /**
     * Compute diversity score - lower is better match to S&P 500 targets
     */
    computeDiversityScore: function(features, targets) {
        let score = 0;
        
        // Penalize deviation from target means (normalized by target std)
        if (targets.totalReturn) {
            const dev = Math.abs(features.totalReturn - targets.totalReturn.targetMean);
            score += (dev / targets.totalReturn.targetStd) ** 2;
        }
        if (targets.volatility && features.vol !== undefined) {
            const dev = Math.abs(features.vol - targets.volatility.targetMean);
            score += (dev / targets.volatility.targetStd) ** 2;
        }
        if (targets.maxDrawdown) {
            const dev = Math.abs(features.maxDrawdown - targets.maxDrawdown.targetMean);
            score += (dev / targets.maxDrawdown.targetStd) ** 2;
        }
        if (targets.halfDiff) {
            const dev = Math.abs(features.halfDiff - targets.halfDiff.targetMean);
            score += (dev / targets.halfDiff.targetStd) ** 2;
        }
        
        return score;
    },

    /**
     * Create subject assignments
     */
    createSubjectAssignments: function(pool, numSubjects, tasksPerBlock, rng) {
        const subjects = [];
        const poolIndices = Utils.range(pool.length);
        
        for (let i = 0; i < numSubjects; i++) {
            const shuffled = Utils.shuffle(poolIndices.slice(), rng);
            const assignedIndices = shuffled.slice(0, tasksPerBlock);
            const assignedBases = assignedIndices.map(idx => pool[idx].id);
            
            subjects.push({
                subjectId: Utils.generateId('S', i + 1),
                assignedBases,
                baseIndices: assignedIndices,
                preTaskOrder: Utils.shuffle(Utils.range(tasksPerBlock), rng),
                postTaskOrder: Utils.shuffle(Utils.range(tasksPerBlock), rng)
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
            std: Utils.std(stats.returnDistribution.preMean)
        };
        stats.returnDistribution.postStats = {
            mean: Utils.mean(stats.returnDistribution.postMean),
            std: Utils.std(stats.returnDistribution.postMean)
        };
        
        return stats;
    },

    /**
     * Compute numerical S&P 500 comparison metrics
     */
    computeSP500Comparison: function(pool) {
        const sp500 = Config.sp500Monthly;
        
        const p1Returns = pool.map(b => b.P1.features.totalReturn);
        const p1Vols = pool.map(b => b.P1.features.vol);
        const p1Drawdowns = pool.map(b => b.P1.features.maxDrawdown);
        const p1HalfDiffs = pool.map(b => b.P1.features.halfDiff);
        const p1MeanAbsChg = pool.map(b => b.P1.features.meanAbsChg);
        
        const computeMetrics = (poolValues, sp500Target) => {
            const poolMean = Utils.mean(poolValues);
            const poolStd = Utils.std(poolValues);
            const meanDiff = poolMean - sp500Target.mean;
            const stdRatio = poolStd / sp500Target.std;
            const mse = meanDiff ** 2 + (poolStd - sp500Target.std) ** 2;
            
            return {
                pool: { mean: poolMean, std: poolStd, min: Utils.min(poolValues), max: Utils.max(poolValues) },
                sp500: { mean: sp500Target.mean, std: sp500Target.std },
                meanDiff,
                stdRatio,
                mse: mse,
                matchScore: Math.max(0, 100 - mse * 1000)  // 0-100 score
            };
        };
        
        return {
            totalReturn: computeMetrics(p1Returns, sp500.totalReturn),
            volatility: computeMetrics(p1Vols, sp500.volatility),
            maxDrawdown: computeMetrics(p1Drawdowns, sp500.maxDrawdown),
            halfDiff: computeMetrics(p1HalfDiffs, sp500.halfDiff),
            meanAbsChg: computeMetrics(p1MeanAbsChg, sp500.meanAbsChg),
            probPositive: {
                pool: p1Returns.filter(r => r > 0).length / p1Returns.length,
                sp500: sp500.probPositive,
                diff: Math.abs(p1Returns.filter(r => r > 0).length / p1Returns.length - sp500.probPositive)
            }
        };
    },

    getPreTasks: function(subject, pool) {
        return subject.preTaskOrder.map((taskIdx, i) => {
            const baseIdx = subject.baseIndices[taskIdx];
            const base = pool[baseIdx];
            return {
                taskNumber: i + 1,
                baseId: base.id,
                baseIndex: baseIdx,
                variation: 'P1',
                prices: base.P1.prices,
                returns: base.P1.orderedReturns,
                features: base.P1.features,
                totalReturn: base.P1.features.totalReturn
            };
        });
    },

    getPostTasks: function(subject, pool) {
        return subject.postTaskOrder.map((taskIdx, i) => {
            const baseIdx = subject.baseIndices[taskIdx];
            const base = pool[baseIdx];
            return {
                taskNumber: i + 1,
                baseId: base.id,
                baseIndex: baseIdx,
                variation: 'P2',
                prices: base.P2.prices,
                returns: base.P2.orderedReturns,
                features: base.P2.features,
                totalReturn: base.P2.features.totalReturn
            };
        });
    },

    getRepresentativeSamples: function(pool) {
        if (pool.length <= 10) return pool;
        const sorted = pool.slice().sort((a, b) => a.P1.features.totalReturn - b.P1.features.totalReturn);
        const samples = [];
        const step = (sorted.length - 1) / 9;
        for (let i = 0; i < 10; i++) {
            samples.push(sorted[Math.round(i * step)]);
        }
        return samples;
    },

    /**
     * Get representatives by feature category
     */
    getFeatureRepresentatives: function(pool, featureName, numBins = 3) {
        const sorted = pool.slice().sort((a, b) => 
            a.P1.features[featureName] - b.P1.features[featureName]
        );
        
        const representatives = [];
        const labels = ['Low', 'Medium', 'High'];
        
        for (let i = 0; i < numBins; i++) {
            const binStart = Math.floor(i * sorted.length / numBins);
            const binEnd = Math.floor((i + 1) * sorted.length / numBins);
            const binItems = sorted.slice(binStart, binEnd);
            
            // Pick median of each bin
            const midIdx = Math.floor(binItems.length / 2);
            representatives.push({
                label: labels[i],
                base: binItems[midIdx],
                binSize: binItems.length,
                binPercent: (binItems.length / pool.length * 100).toFixed(1),
                range: {
                    min: binItems[0].P1.features[featureName],
                    max: binItems[binItems.length - 1].P1.features[featureName]
                }
            });
        }
        
        return representatives;
    }
};
