/**
 * generator.js - Main generation orchestration
 */

const Generator = {
    /**
     * Generate complete experiment data
     */
    generate: async function(config, progressCallback) {
        const rng = Utils.createRNG(config.seed);
        
        // Step 1: Generate base returns
        progressCallback(0, 'Generating base returns...');
        const bases = [];
        for (let i = 0; i < config.poolSize * 2; i++) {
            bases.push(Returns.generateBase(config.periods, config.pUp, rng));
        }
        
        // Step 2: Filter bases
        progressCallback(0.1, 'Filtering bases...');
        const filteredBases = [];
        for (const base of bases) {
            const prices = Prices.fromReturns(base);
            const features = Features.calculate(prices, base);
            if (Features.passesFilters(features)) {
                filteredBases.push(base);
                if (filteredBases.length >= config.poolSize) break;
            }
        }
        
        // If not enough, add unfiltered ones
        if (filteredBases.length < config.poolSize) {
            for (const base of bases) {
                if (!filteredBases.includes(base)) {
                    filteredBases.push(base);
                    if (filteredBases.length >= config.poolSize) break;
                }
            }
        }
        
        // Step 3: Process pool (find P1/P2 for each base)
        const pool = [];
        for (let i = 0; i < Math.min(filteredBases.length, config.poolSize); i++) {
            const progress = 0.1 + (i / config.poolSize) * 0.7;
            progressCallback(progress, `Processing base ${i + 1}/${config.poolSize}`);
            
            const result = Matching.processBase(filteredBases[i], config.candidatesPerBase, rng);
            
            pool.push({
                id: Utils.generateId('B', i + 1),
                returns: filteredBases[i],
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
                    features: result.p2.features
                },
                matchDistance: result.matchDistance
            });
        }
        
        // Step 4: Create subject assignments
        progressCallback(0.85, 'Creating subject assignments...');
        const subjects = this.createSubjectAssignments(pool, config.numSubjects, config.tasksPerBlock, rng);
        
        // Step 5: Compute statistics
        progressCallback(0.95, 'Computing statistics...');
        const poolStatistics = Matching.computePoolStatistics(pool);
        const subjectStatistics = this.computeSubjectStatistics(subjects, pool);
        
        progressCallback(1.0, 'Complete!');
        
        return {
            metadata: {
                generated: new Date().toISOString(),
                version: '2.0',
                config: config
            },
            pool: pool,
            subjects: subjects,
            poolStatistics: poolStatistics,
            subjectStatistics: subjectStatistics
        };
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
            returnDistribution: {
                preMean: [],
                postMean: []
            }
        };
        
        for (const base of pool) {
            stats.baseUsage[base.id] = 0;
        }
        
        for (const subject of subjects) {
            for (const baseId of subject.assignedBases) {
                stats.baseUsage[baseId]++;
            }
            
            let preReturnSum = 0;
            let postReturnSum = 0;
            
            for (const idx of subject.baseIndices) {
                preReturnSum += pool[idx].P1.features.totalReturn;
                postReturnSum += pool[idx].P2.features.totalReturn;
            }
            
            const numTasks = subject.baseIndices.length;
            stats.returnDistribution.preMean.push(preReturnSum / numTasks);
            stats.returnDistribution.postMean.push(postReturnSum / numTasks);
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
                orderInSequence: i,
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
                orderInSequence: i,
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
    }
};
