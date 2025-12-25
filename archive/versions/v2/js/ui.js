/**
 * ui.js - User interface management
 */

const UI = {
    data: null,

    init: function() {
        this.bindEvents();
        this.updateUIState();
        this.renderLiterature();
        this.renderCalibration();
    },

    bindEvents: function() {
        document.getElementById('generateBtn').addEventListener('click', () => this.handleGenerate());
        document.getElementById('exportJsonBtn').addEventListener('click', () => this.handleExportJSON());
        document.getElementById('exportCsvBtn').addEventListener('click', () => this.handleExportCSV());
        document.getElementById('importFile').addEventListener('change', (e) => this.handleImport(e));
        document.getElementById('baseSelect').addEventListener('change', (e) => this.handleBaseSelect(e));
        document.getElementById('compareBtn').addEventListener('click', () => this.handleCompare());
        document.getElementById('subjectSelect').addEventListener('change', (e) => this.handleSubjectSelect(e));
    },

    handleGenerate: async function() {
        const config = this.getConfig();
        if (config.poolSize < 5) {
            this.showAlert('Pool size must be at least 5', 'error');
            return;
        }
        
        this.showProgress(true);
        document.getElementById('generateBtn').disabled = true;
        
        try {
            this.data = await Generator.generate(config, (progress, message) => {
                this.updateProgress(progress, message);
            });
            
            this.populateSelectors();
            this.updateStatistics();
            this.updateUIState();
            
            this.showAlert(`Generated ${config.poolSize} bases with ${config.numSubjects} subject assignments`, 'success');
        } catch (err) {
            this.showAlert('Generation failed: ' + err.message, 'error');
            console.error(err);
        } finally {
            this.showProgress(false);
            document.getElementById('generateBtn').disabled = false;
        }
    },

    getConfig: function() {
        return {
            poolSize: parseInt(document.getElementById('poolSize').value),
            candidatesPerBase: parseInt(document.getElementById('candidatesPerBase').value),
            numSubjects: parseInt(document.getElementById('numSubjects').value),
            tasksPerBlock: parseInt(document.getElementById('tasksPerBlock').value),
            periods: parseInt(document.getElementById('periods').value),
            pUp: parseFloat(document.getElementById('pUp').value),
            returnNoisePercent: parseFloat(document.getElementById('returnNoise').value),
            matchStrictness: parseFloat(document.getElementById('matchStrictness').value),
            seed: document.getElementById('seed').value || null
        };
    },

    // === LITERATURE TAB ===
    renderLiterature: function() {
        const container = document.getElementById('literatureContent');
        if (!container) return;
        
        let html = `
            <div class="info-box" style="margin-bottom: 20px;">
                <h4>Overview</h4>
                <p>This tool implements price path generation based on peer-reviewed experimental economics literature. 
                Each feature is grounded in empirical research on how investors perceive and respond to price histories.</p>
            </div>
            
            <h3>📖 Key Papers</h3>
            <div class="literature-grid">
        `;
        
        for (const [key, ref] of Object.entries(Config.literature)) {
            html += `
                <div class="literature-card">
                    <h4>${ref.authors} (${ref.year})</h4>
                    <p class="lit-title">"${ref.title}"</p>
                    <p class="lit-journal">${ref.journal}</p>
                    <p class="lit-contribution"><strong>Key contribution:</strong> ${ref.contribution}</p>
                </div>
            `;
        }
        
        html += `</div>
            
            <h3 style="margin-top: 30px;">📊 Feature Definitions</h3>
            <p>Each feature captures a specific aspect of price path perception identified in the literature:</p>
            <table class="feature-detail-table">
                <thead>
                    <tr>
                        <th>Feature</th>
                        <th>Description</th>
                        <th>Formula</th>
                        <th>Literature Source</th>
                        <th>S&P 500 Benchmark</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        for (const [key, info] of Object.entries(Config.featureDescriptions)) {
            html += `
                <tr>
                    <td><strong>${info.name}</strong></td>
                    <td>${info.description}</td>
                    <td><code>${info.formula}</code></td>
                    <td>${info.literature}</td>
                    <td>${info.sp500Benchmark}</td>
                </tr>
            `;
        }
        
        html += `</tbody></table>`;
        container.innerHTML = html;
    },

    // === CALIBRATION TAB ===
    renderCalibration: function() {
        const container = document.getElementById('calibrationContent');
        if (!container) return;
        
        const benchmarks = Config.sp500Benchmarks;
        
        let html = `
            <div class="info-box" style="margin-bottom: 20px;">
                <h4>S&P 500 Empirical Benchmarks</h4>
                <p>The pool is calibrated to match real S&P 500 characteristics based on historical data (1950-2023).
                This ensures experimental stimuli reflect realistic market behavior.</p>
            </div>
            
            <h3>📈 Daily S&P 500 Characteristics</h3>
            <div class="benchmark-grid">
                <div class="benchmark-card">
                    <div class="benchmark-value">${(benchmarks.dailyVolatility.mean * 100).toFixed(1)}%</div>
                    <div class="benchmark-label">Daily Volatility</div>
                    <div class="benchmark-desc">${benchmarks.dailyVolatility.description}</div>
                </div>
                <div class="benchmark-card">
                    <div class="benchmark-value">${(benchmarks.probUpDay.mean * 100).toFixed(0)}%</div>
                    <div class="benchmark-label">Probability Up Day</div>
                    <div class="benchmark-desc">${benchmarks.probUpDay.description}</div>
                </div>
                <div class="benchmark-card">
                    <div class="benchmark-value">${(benchmarks.avgAnnualDrawdown.mean * 100).toFixed(0)}%</div>
                    <div class="benchmark-label">Avg Annual Drawdown</div>
                    <div class="benchmark-desc">${benchmarks.avgAnnualDrawdown.description}</div>
                </div>
                <div class="benchmark-card">
                    <div class="benchmark-value">${(benchmarks.avgAnnualReturn.mean * 100).toFixed(1)}%</div>
                    <div class="benchmark-label">Avg Annual Return</div>
                    <div class="benchmark-desc">${benchmarks.avgAnnualReturn.description}</div>
                </div>
            </div>
            
            <h3 style="margin-top: 30px;">📅 Monthly (25-Day) Benchmarks</h3>
            <p>Since our experimental stimuli use 25 periods, these monthly benchmarks are most relevant:</p>
            <div class="benchmark-grid">
                <div class="benchmark-card">
                    <div class="benchmark-value">${(benchmarks.monthly.expectedReturn * 100).toFixed(1)}%</div>
                    <div class="benchmark-label">Expected Monthly Return</div>
                </div>
                <div class="benchmark-card">
                    <div class="benchmark-value">${(benchmarks.monthly.volatility * 100).toFixed(1)}%</div>
                    <div class="benchmark-label">Monthly Volatility</div>
                </div>
                <div class="benchmark-card">
                    <div class="benchmark-value">${(benchmarks.monthly.probPositive * 100).toFixed(0)}%</div>
                    <div class="benchmark-label">Prob. Positive Month</div>
                </div>
                <div class="benchmark-card">
                    <div class="benchmark-value">${(benchmarks.monthly.avgDrawdown * 100).toFixed(0)}%</div>
                    <div class="benchmark-label">Avg Monthly Drawdown</div>
                </div>
            </div>
            
            <h3 style="margin-top: 30px;">⚙️ Zeisberger Process Calibration</h3>
            <div class="info-box">
                <p>The Zeisberger (2017) process generates returns as follows:</p>
                <ul>
                    <li><strong>Return magnitudes:</strong> ±1%, ±3%, ±5% (weighted 50%, 35%, 15%)</li>
                    <li><strong>P(Up):</strong> 60% for positive expected return condition, 40% for negative</li>
                    <li><strong>Expected return per period:</strong> 0.6×(+weighted avg) + 0.4×(−weighted avg) ≈ +0.5% per period</li>
                    <li><strong>Over 25 periods:</strong> Expected ~12.5% total return</li>
                </ul>
                <p>This produces realistic volatility (~2% per period) matching S&P 500 daily movements.</p>
            </div>
        `;
        
        // Add comparison if data exists
        if (this.data && this.data.sp500Comparison) {
            html += this.renderSP500Comparison();
        }
        
        container.innerHTML = html;
    },

    renderSP500Comparison: function() {
        const comp = this.data.sp500Comparison;
        
        return `
            <h3 style="margin-top: 30px;">📊 Current Pool vs S&P 500</h3>
            <table class="comparison-table">
                <thead>
                    <tr>
                        <th>Metric</th>
                        <th>Pool Mean</th>
                        <th>Pool Std</th>
                        <th>S&P 500 Benchmark</th>
                        <th>Match Quality</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Total Return</td>
                        <td>${Utils.formatPercent(comp.totalReturn.pool.mean)}</td>
                        <td>${Utils.formatPercent(comp.totalReturn.pool.std)}</td>
                        <td>${comp.totalReturn.sp500.description}</td>
                        <td class="match-${comp.totalReturn.match.toLowerCase()}">${comp.totalReturn.match}</td>
                    </tr>
                    <tr>
                        <td>Volatility</td>
                        <td>${Utils.formatPercent(comp.volatility.pool.mean)}</td>
                        <td>${Utils.formatPercent(comp.volatility.pool.std)}</td>
                        <td>${comp.volatility.sp500.description}</td>
                        <td class="match-${comp.volatility.match.toLowerCase()}">${comp.volatility.match}</td>
                    </tr>
                    <tr>
                        <td>Max Drawdown</td>
                        <td>${Utils.formatPercent(comp.maxDrawdown.pool.mean)}</td>
                        <td>${Utils.formatPercent(comp.maxDrawdown.pool.std)}</td>
                        <td>${comp.maxDrawdown.sp500.description}</td>
                        <td class="match-${comp.maxDrawdown.match.toLowerCase()}">${comp.maxDrawdown.match}</td>
                    </tr>
                    <tr>
                        <td>Prob. Positive</td>
                        <td>${Utils.formatPercent(comp.probPositive.pool)}</td>
                        <td>—</td>
                        <td>${Utils.formatPercent(comp.probPositive.sp500)}</td>
                        <td class="match-${comp.probPositive.match.toLowerCase()}">${comp.probPositive.match}</td>
                    </tr>
                </tbody>
            </table>
        `;
    },

    // === POOL OVERVIEW TAB ===
    updatePoolOverview: function() {
        if (!this.data) return;
        
        const container = document.getElementById('poolOverviewContent');
        const pool = this.data.pool;
        const stats = this.data.poolStatistics;
        
        let html = `
            <div class="card" style="margin-bottom: 20px;">
                <div class="card-header"><h3>📊 Pool Summary</h3></div>
                <div class="summary-grid">
                    <div class="summary-stat">
                        <div class="summary-stat-value">${pool.length}</div>
                        <div class="summary-stat-label">Bases in Pool</div>
                    </div>
                    <div class="summary-stat">
                        <div class="summary-stat-value">${this.data.subjects.length}</div>
                        <div class="summary-stat-label">Subject Assignments</div>
                    </div>
                    <div class="summary-stat">
                        <div class="summary-stat-value">${stats.matchDistance.mean.toFixed(3)}</div>
                        <div class="summary-stat-label">Avg P1/P2 Distance</div>
                    </div>
                    <div class="summary-stat">
                        <div class="summary-stat-value">±${Utils.formatPercent(Math.abs(stats.returnNoise.mean))}</div>
                        <div class="summary-stat-label">Avg Return Noise</div>
                    </div>
                </div>
            </div>
            
            <div class="grid">
                <div class="card">
                    <h3>🌊 Price Path Distribution</h3>
                    <p class="chart-desc">Shaded bands show 10th-90th and 25th-75th percentiles across all P1 paths. Median in purple.</p>
                    <canvas id="poolOverviewChart" width="600" height="300"></canvas>
                </div>
                <div class="card">
                    <h3>📊 End Price Distribution</h3>
                    <p class="chart-desc">Histogram of final prices. Green = gain, Red = loss relative to start (1.0).</p>
                    <canvas id="endPriceDistChart" width="600" height="300"></canvas>
                </div>
            </div>
            
            <div class="card" style="margin-top: 20px;">
                <h3>🎯 10 Representative Samples</h3>
                <p class="chart-desc">Evenly spaced by total return to show pool diversity. Click any chart to explore that base.</p>
                <div class="representative-grid" id="representativeGrid"></div>
            </div>
            
            <div class="card" style="margin-top: 20px;">
                <h3>📈 S&P 500 Comparison</h3>
                ${this.renderSP500Comparison()}
            </div>
            
            <div class="card" style="margin-top: 20px;">
                <h3>📉 Feature Distributions</h3>
                <p class="chart-desc">Distribution of key features across the pool compared to S&P 500 benchmarks.</p>
                <div class="feature-dist-grid">
                    <div class="feature-dist-item">
                        <canvas id="returnDistChart" width="280" height="200"></canvas>
                        <div class="feature-dist-label">Total Return Distribution</div>
                    </div>
                    <div class="feature-dist-item">
                        <canvas id="volDistChart" width="280" height="200"></canvas>
                        <div class="feature-dist-label">Volatility Distribution</div>
                    </div>
                    <div class="feature-dist-item">
                        <canvas id="drawdownDistChart" width="280" height="200"></canvas>
                        <div class="feature-dist-label">Max Drawdown Distribution</div>
                    </div>
                    <div class="feature-dist-item">
                        <canvas id="halfDiffDistChart" width="280" height="200"></canvas>
                        <div class="feature-dist-label">Convexity (halfDiff) Distribution</div>
                    </div>
                </div>
            </div>
            
            <div class="card" style="margin-top: 20px;">
                <h3>📋 Full Feature Statistics</h3>
                <table class="feature-stats">
                    <thead>
                        <tr>
                            <th>Feature</th>
                            <th>P1 Mean</th>
                            <th>P1 Std</th>
                            <th>P1 Range</th>
                            <th>P2 Mean</th>
                            <th>Avg |P1−P2|</th>
                        </tr>
                    </thead>
                    <tbody id="poolFeatureStats"></tbody>
                </table>
            </div>
        `;
        
        container.innerHTML = html;
        
        // Render charts
        setTimeout(() => {
            this.drawPoolCharts();
            this.drawRepresentativeSamples();
            this.drawFeatureDistributions();
            this.fillPoolFeatureStats();
        }, 50);
    },

    drawPoolCharts: function() {
        const overviewCanvas = document.getElementById('poolOverviewChart');
        if (overviewCanvas) Charts.drawPoolOverview(overviewCanvas, this.data.pool);
        
        const distCanvas = document.getElementById('endPriceDistChart');
        if (distCanvas) Charts.drawEndPriceDistribution(distCanvas, this.data.pool);
    },

    drawRepresentativeSamples: function() {
        const grid = document.getElementById('representativeGrid');
        if (!grid) return;
        
        const samples = Generator.getRepresentativeSamples(this.data.pool);
        
        let html = '';
        samples.forEach((base, i) => {
            html += `
                <div class="rep-sample" onclick="UI.selectBase('${base.id}')">
                    <canvas id="repChart${i}" width="140" height="100"></canvas>
                    <div class="rep-label">
                        <strong>${base.id}</strong><br>
                        Return: ${Utils.formatPercent(base.totalReturn)}
                    </div>
                </div>
            `;
        });
        grid.innerHTML = html;
        
        // Draw mini charts
        setTimeout(() => {
            samples.forEach((base, i) => {
                const canvas = document.getElementById(`repChart${i}`);
                if (canvas) {
                    Charts.drawMini(canvas, base.P1.prices, { 
                        color: Config.colors.p1,
                        background: base.totalReturn >= 0 ? '#f0fdf4' : '#fef2f2'
                    });
                }
            });
        }, 10);
    },

    drawFeatureDistributions: function() {
        const pool = this.data.pool;
        
        // Total Return
        const returns = pool.map(b => b.P1.features.totalReturn);
        Charts.drawHistogram(document.getElementById('returnDistChart'), returns, {
            title: 'Total Return',
            benchmark: Config.sp500Benchmarks.monthly.expectedReturn,
            benchmarkLabel: 'S&P 500'
        });
        
        // Volatility
        const vols = pool.map(b => b.P1.features.vol);
        Charts.drawHistogram(document.getElementById('volDistChart'), vols, {
            title: 'Volatility',
            benchmark: Config.sp500Benchmarks.monthly.volatility / Math.sqrt(25), // Daily
            benchmarkLabel: 'S&P 500'
        });
        
        // Drawdown
        const drawdowns = pool.map(b => b.P1.features.maxDrawdown);
        Charts.drawHistogram(document.getElementById('drawdownDistChart'), drawdowns, {
            title: 'Max Drawdown',
            benchmark: Config.sp500Benchmarks.monthly.avgDrawdown,
            benchmarkLabel: 'S&P 500'
        });
        
        // Convexity
        const halfDiffs = pool.map(b => b.P1.features.halfDiff);
        Charts.drawHistogram(document.getElementById('halfDiffDistChart'), halfDiffs, {
            title: 'Convexity (halfDiff)',
            benchmark: 0,
            benchmarkLabel: 'Neutral'
        });
    },

    fillPoolFeatureStats: function() {
        const tbody = document.getElementById('poolFeatureStats');
        if (!tbody) return;
        
        const stats = this.data.poolStatistics;
        let html = '';
        
        for (const fname of Features.getAllNames()) {
            const fstats = stats.features[fname];
            html += `
                <tr>
                    <td><strong>${fname}</strong></td>
                    <td>${this.formatFeatureValue(fname, fstats.p1.mean)}</td>
                    <td>${this.formatFeatureValue(fname, fstats.p1.std)}</td>
                    <td>${this.formatFeatureValue(fname, fstats.p1.min)} – ${this.formatFeatureValue(fname, fstats.p1.max)}</td>
                    <td>${this.formatFeatureValue(fname, fstats.p2.mean)}</td>
                    <td>${this.formatFeatureValue(fname, fstats.diff.mean)}</td>
                </tr>
            `;
        }
        tbody.innerHTML = html;
    },

    selectBase: function(baseId) {
        document.getElementById('baseSelect').value = baseId;
        this.handleBaseSelect({ target: { value: baseId } });
        showTab('explore');
    },

    // === SUBJECT TAB ===
    handleSubjectSelect: function(e) {
        const subjectId = e.target.value;
        if (!subjectId || !this.data) return;
        const subject = this.data.subjects.find(s => s.subjectId === subjectId);
        if (!subject) return;
        this.updateSubjectInfo(subject);
    },

    updateSubjectInfo: function(subject) {
        const preTasks = Generator.getPreTasks(subject, this.data.pool);
        const postTasks = Generator.getPostTasks(subject, this.data.pool);
        
        const preAvgReturn = Utils.mean(preTasks.map(t => t.totalReturn));
        const postAvgReturn = Utils.mean(postTasks.map(t => t.totalReturn));
        
        // Calculate percentile ranking
        const allPreReturns = this.data.subjectStatistics.returnDistribution.preMean;
        const percentileRank = this.computePercentileRank(preAvgReturn, allPreReturns);
        
        // Common scale for charts
        let allPrices = [];
        for (const task of [...preTasks, ...postTasks]) allPrices = allPrices.concat(task.prices);
        const priceMin = Math.min(...allPrices) * 0.95;
        const priceMax = Math.max(...allPrices) * 1.05;
        
        let html = `
            <div class="subject-summary">
                <div class="summary-stat">
                    <div class="summary-stat-value">${Utils.formatPercent(preAvgReturn)}</div>
                    <div class="summary-stat-label">Avg Pre Return (P1)</div>
                </div>
                <div class="summary-stat">
                    <div class="summary-stat-value">${Utils.formatPercent(postAvgReturn)}</div>
                    <div class="summary-stat-label">Avg Post Return (P2)</div>
                </div>
                <div class="summary-stat">
                    <div class="summary-stat-value">${percentileRank.toFixed(0)}<sup>th</sup></div>
                    <div class="summary-stat-label">Percentile vs Others</div>
                    <div class="summary-stat-desc">Based on avg pre-task return across ${this.data.subjects.length} subjects</div>
                </div>
                <div class="summary-stat">
                    <div class="summary-stat-value">${subject.assignedBases.length}</div>
                    <div class="summary-stat-label">Tasks per Block</div>
                </div>
            </div>
            
            <div class="info-box" style="margin: 15px 0;">
                <p><strong>How percentile is calculated:</strong> We compute the average total return across this subject's 
                ${preTasks.length} pre-intervention tasks, then compare to all ${this.data.subjects.length} subjects. 
                A ${percentileRank.toFixed(0)}th percentile means this subject sees stimuli with higher average returns 
                than ${percentileRank.toFixed(0)}% of other subjects.</p>
            </div>
            
            <h4>Assigned Bases</h4>
            <p style="font-size: 13px; color: #666;">
                Bases: ${subject.assignedBases.join(', ')}<br>
                Pre order: ${subject.preTaskOrder.map(i => subject.assignedBases[i]).join(' → ')}<br>
                Post order: ${subject.postTaskOrder.map(i => subject.assignedBases[i]).join(' → ')}
            </p>
            
            <div class="task-row">
                <div class="task-block pre">
                    <h4>Pre-Intervention (P1)</h4>
                    <div class="mini-charts-grid">
        `;
        
        for (let i = 0; i < preTasks.length; i++) {
            const task = preTasks[i];
            html += `
                <div class="mini-chart-wrapper">
                    <canvas id="preTask${i}" width="140" height="100"></canvas>
                    <div class="mini-chart-label">
                        Task ${i + 1}: ${task.baseId}<br>
                        <span class="badge badge-p1">P1</span> ${Utils.formatPercent(task.totalReturn)}
                    </div>
                </div>
            `;
        }
        
        html += `
                    </div>
                </div>
                <div class="task-block post">
                    <h4>Post-Intervention (P2 with noise)</h4>
                    <div class="mini-charts-grid">
        `;
        
        for (let i = 0; i < postTasks.length; i++) {
            const task = postTasks[i];
            const matchingPreIdx = preTasks.findIndex(pt => pt.baseId === task.baseId);
            html += `
                <div class="mini-chart-wrapper">
                    <canvas id="postTask${i}" width="140" height="100"></canvas>
                    <div class="mini-chart-label">
                        Task ${i + 1}: ${task.baseId}<br>
                        <span class="badge badge-p2">P2</span> ${Utils.formatPercent(task.totalReturn)}
                        ${matchingPreIdx >= 0 ? `<br><small>↔ Pre Task ${matchingPreIdx + 1}</small>` : ''}
                    </div>
                </div>
            `;
        }
        
        html += `
                    </div>
                </div>
            </div>
            
            <h4>Task Details</h4>
            <table class="feature-stats">
                <thead><tr><th>Base</th><th>Pre Task #</th><th>Post Task #</th><th>P1 Return</th><th>P2 Return</th><th>Difference</th></tr></thead>
                <tbody>
        `;
        
        for (let i = 0; i < subject.assignedBases.length; i++) {
            const baseIdx = subject.baseIndices[i];
            const base = this.data.pool[baseIdx];
            const preTaskNum = subject.preTaskOrder.indexOf(i) + 1;
            const postTaskNum = subject.postTaskOrder.indexOf(i) + 1;
            const diff = base.P2.features.totalReturn - base.P1.features.totalReturn;
            
            html += `
                <tr>
                    <td>${base.id}</td>
                    <td>${preTaskNum}</td>
                    <td>${postTaskNum}</td>
                    <td>${Utils.formatPercent(base.P1.features.totalReturn)}</td>
                    <td>${Utils.formatPercent(base.P2.features.totalReturn)}</td>
                    <td>${diff >= 0 ? '+' : ''}${Utils.formatPercent(diff)}</td>
                </tr>
            `;
        }
        
        html += '</tbody></table>';
        document.getElementById('subjectInfo').innerHTML = html;
        
        // Draw mini charts
        setTimeout(() => {
            for (let i = 0; i < preTasks.length; i++) {
                const canvas = document.getElementById(`preTask${i}`);
                if (canvas) Charts.drawMini(canvas, preTasks[i].prices, { color: Config.colors.p1, priceMin, priceMax });
            }
            for (let i = 0; i < postTasks.length; i++) {
                const canvas = document.getElementById(`postTask${i}`);
                if (canvas) Charts.drawMini(canvas, postTasks[i].prices, { color: Config.colors.p2, priceMin, priceMax });
            }
        }, 50);
    },

    computePercentileRank: function(value, arr) {
        const sorted = arr.slice().sort((a, b) => a - b);
        let count = 0;
        for (const v of sorted) { if (v <= value) count++; }
        return (count / sorted.length) * 100;
    },

    // === OTHER HANDLERS ===
    populateSelectors: function() {
        if (!this.data) return;
        
        const baseOptions = this.data.pool.map(b => 
            `<option value="${b.id}">${b.id} (Return: ${Utils.formatPercent(b.totalReturn)})</option>`
        ).join('');
        
        document.getElementById('baseSelect').innerHTML = '<option value="">Select a base...</option>' + baseOptions;
        document.getElementById('compareBase1').innerHTML = '<option value="">Select base 1...</option>' + baseOptions;
        document.getElementById('compareBase2').innerHTML = '<option value="">Select base 2...</option>' + baseOptions;
        
        const subjectOptions = this.data.subjects.slice(0, 100).map(s => 
            `<option value="${s.subjectId}">${s.subjectId}</option>`
        ).join('');
        
        document.getElementById('subjectSelect').innerHTML = 
            '<option value="">Select a subject...</option>' + subjectOptions +
            (this.data.subjects.length > 100 ? '<option disabled>... and more</option>' : '');
    },

    updateStatistics: function() {
        if (!this.data) return;
        
        const stats = this.data.poolStatistics;
        const sizeInfo = Exporter.getSizeInfo(this.data);
        
        let html = `
            <div class="summary-grid">
                <div class="summary-stat">
                    <div class="summary-stat-value">${stats.poolSize}</div>
                    <div class="summary-stat-label">Bases in Pool</div>
                </div>
                <div class="summary-stat">
                    <div class="summary-stat-value">${this.data.subjects.length}</div>
                    <div class="summary-stat-label">Subject Assignments</div>
                </div>
                <div class="summary-stat">
                    <div class="summary-stat-value">${stats.matchDistance.mean.toFixed(4)}</div>
                    <div class="summary-stat-label">Avg Match Distance</div>
                </div>
                <div class="summary-stat">
                    <div class="summary-stat-value">${sizeInfo.kb} KB</div>
                    <div class="summary-stat-label">Data Size</div>
                </div>
            </div>
        `;
        
        document.getElementById('statistics').innerHTML = html;
    },

    handleBaseSelect: function(e) {
        const baseId = e.target.value;
        if (!baseId || !this.data) return;
        const base = this.data.pool.find(b => b.id === baseId);
        if (!base) return;
        
        const canvas = document.getElementById('comparisonChart');
        Charts.drawComparison(canvas, base.P1.prices, base.P2.prices, { title: base.id });
        this.updateBaseFeatures(base);
    },

    updateBaseFeatures: function(base) {
        const returnDiff = base.P2.features.totalReturn - base.P1.features.totalReturn;
        
        let html = `
            <h4>Feature Comparison: ${base.id}</h4>
            <div class="info-box" style="margin-bottom: 15px;">
                <p><strong>Match Distance:</strong> ${base.matchDistance.toFixed(4)} 
                (lower = more similar P1/P2 shapes)</p>
                <p><strong>Return Difference:</strong> ${returnDiff >= 0 ? '+' : ''}${Utils.formatPercent(returnDiff)} 
                (P2 has intentional noise to prevent recognition)</p>
            </div>
            <table class="feature-stats">
                <thead><tr><th>Feature</th><th>P1</th><th>P2</th><th>Difference</th></tr></thead>
                <tbody>
        `;
        
        for (const fname of Features.getAllNames()) {
            const p1Val = base.P1.features[fname];
            const p2Val = base.P2.features[fname];
            const diff = p2Val - p1Val;
            
            html += `
                <tr>
                    <td title="${Config.featureDescriptions[fname]?.description || ''}">${fname}</td>
                    <td>${this.formatFeatureValue(fname, p1Val)}</td>
                    <td>${this.formatFeatureValue(fname, p2Val)}</td>
                    <td>${diff >= 0 ? '+' : ''}${this.formatFeatureValue(fname, diff)}</td>
                </tr>
            `;
        }
        
        html += '</tbody></table>';
        document.getElementById('baseFeatures').innerHTML = html;
    },

    handleCompare: function() {
        const base1Id = document.getElementById('compareBase1').value;
        const base2Id = document.getElementById('compareBase2').value;
        
        if (!base1Id || !base2Id || !this.data) {
            this.showAlert('Please select two bases to compare', 'error');
            return;
        }
        
        const base1 = this.data.pool.find(b => b.id === base1Id);
        const base2 = this.data.pool.find(b => b.id === base2Id);
        if (!base1 || !base2) return;
        
        const canvas = document.getElementById('compareChart');
        Charts.drawMultiComparison(canvas, base1, base2);
        this.updateCompareFeatures(base1, base2);
    },

    updateCompareFeatures: function(base1, base2) {
        let html = `
            <h4>Feature Comparison: ${base1.id} vs ${base2.id}</h4>
            <table class="feature-stats">
                <thead><tr><th>Feature</th><th>${base1.id} P1</th><th>${base1.id} P2</th><th>${base2.id} P1</th><th>${base2.id} P2</th></tr></thead>
                <tbody>
        `;
        
        for (const fname of Features.getAllNames()) {
            html += `
                <tr>
                    <td>${fname}</td>
                    <td>${this.formatFeatureValue(fname, base1.P1.features[fname])}</td>
                    <td>${this.formatFeatureValue(fname, base1.P2.features[fname])}</td>
                    <td>${this.formatFeatureValue(fname, base2.P1.features[fname])}</td>
                    <td>${this.formatFeatureValue(fname, base2.P2.features[fname])}</td>
                </tr>
            `;
        }
        
        html += '</tbody></table>';
        document.getElementById('compareFeatures').innerHTML = html;
    },

    handleExportJSON: function() { if (this.data) Exporter.downloadJSON(this.data); },
    handleExportCSV: function() { if (this.data) Exporter.downloadCSV(this.data); },

    handleImport: async function(e) {
        const file = e.target.files[0];
        if (!file) return;
        try {
            this.data = await Exporter.loadFromFile(file);
            this.populateSelectors();
            this.updateStatistics();
            this.updateUIState();
            this.showAlert(`Loaded ${this.data.pool.length} bases with ${this.data.subjects.length} subjects`, 'success');
        } catch (err) {
            this.showAlert('Import failed: ' + err.message, 'error');
        }
        e.target.value = '';
    },

    updateUIState: function() {
        const hasData = this.data !== null;
        document.getElementById('exportJsonBtn').disabled = !hasData;
        document.getElementById('exportCsvBtn').disabled = !hasData;
    },

    formatFeatureValue: function(fname, value) {
        if (['totalReturn', 'halfDiff', 'meanAbsChg', 'lastNTrend', 'vol', 'maxDrawdown', 'priceRange', 'largestDrop', 'largestGain'].includes(fname)) {
            return Utils.formatPercent(value);
        } else if (['maxPosition', 'minPosition'].includes(fname)) {
            return value.toFixed(2);
        }
        return typeof value === 'number' ? value.toFixed(1) : String(value);
    },

    showProgress: function(show) { document.getElementById('progressContainer').style.display = show ? 'block' : 'none'; },
    updateProgress: function(progress, message) {
        document.getElementById('progressBar').style.width = (progress * 100) + '%';
        document.getElementById('progressText').textContent = message;
    },

    showAlert: function(message, type = 'info') {
        const container = document.getElementById('alertContainer');
        container.className = `alert alert-${type}`;
        container.textContent = message;
        container.style.display = 'block';
        if (type === 'success') setTimeout(() => { container.style.display = 'none'; }, 5000);
    }
};
