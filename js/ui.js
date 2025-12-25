/**
 * ui.js - User interface management with comprehensive features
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
        document.getElementById('generateBtn').textContent = '⏳ Generating...';
        
        try {
            this.data = await Generator.generate(config, (progress, message) => {
                this.updateProgress(progress, message);
            });
            
            this.populateSelectors();
            this.updateStatistics();
            this.updateUIState();
            this.renderCalibration();
            
            this.showAlert(`Generated ${config.poolSize} bases in ${this.data.metadata.generationTime}s`, 'success');
        } catch (err) {
            this.showAlert('Generation failed: ' + err.message, 'error');
            console.error(err);
        } finally {
            this.showProgress(false);
            document.getElementById('generateBtn').disabled = false;
            document.getElementById('generateBtn').textContent = '🎲 Generate Pool';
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
            seed: document.getElementById('seed').value || Date.now().toString()
        };
    },

    // === LITERATURE TAB ===
    renderLiterature: function() {
        const container = document.getElementById('literatureContent');
        if (!container) return;
        
        let html = `
            <div class="info-box" style="margin-bottom: 20px;">
                <h4>About This Tool</h4>
                <p>This generator creates price path stimuli based on peer-reviewed experimental economics literature. 
                Each period represents <strong>one month</strong> of price changes, calibrated to match S&P 500 monthly characteristics.</p>
                <p><strong>Price normalization:</strong> All price paths end at 1.0 (the final price), so starting prices vary based on total return. 
                This prevents subjects from easily recognizing that P1 and P2 come from the same underlying returns.</p>
            </div>
            
            <h3>📖 Key Research Papers</h3>
            <div class="literature-grid">
        `;
        
        for (const [key, ref] of Object.entries(Config.literature)) {
            html += `
                <div class="literature-card">
                    <h4>${ref.authors} (${ref.year})</h4>
                    <p class="lit-title">"${ref.title}"</p>
                    <p class="lit-journal">${ref.journal}, ${ref.volume}</p>
                    <p class="lit-doi">DOI: <a href="${ref.url}" target="_blank">${ref.doi}</a></p>
                    <p class="lit-contribution"><strong>Key contribution:</strong> ${ref.contribution}</p>
                </div>
            `;
        }
        
        html += `</div>
            
            <h3 style="margin-top: 30px;">📊 The 15 Features</h3>
            <p>Each feature captures a specific aspect of price path perception identified in the literature. All features are weighted equally (1.0).</p>
            <table class="feature-detail-table">
                <thead>
                    <tr>
                        <th>Feature</th>
                        <th>Description</th>
                        <th>Formula</th>
                        <th>Literature</th>
                        <th>S&P 500 Monthly</th>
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
                    <td>${info.sp500Monthly}</td>
                </tr>
            `;
        }
        
        html += `</tbody></table>
            
            <h3 style="margin-top: 30px;">🔬 Zeisberger Return Generation Process</h3>
            <div class="info-box">
                <p>The price generation follows Zeisberger (2022)'s discrete return magnitude approach:</p>
                <ol>
                    <li>Each period, a return magnitude is drawn: <strong>±1%</strong> (50%), <strong>±3%</strong> (35%), or <strong>±5%</strong> (15%)</li>
                    <li>The sign is determined by P(Up): <strong>60%</strong> positive for positive E[R], <strong>40%</strong> for negative E[R]</li>
                    <li>With P(Up)=60%: Expected return per period ≈ 0.6×μ - 0.4×μ = 0.2×μ where μ = weighted avg magnitude</li>
                    <li>Over 25 periods: Expected total return ≈ 5×(0.2×2.15%) ≈ +5.4%</li>
                </ol>
                <p><strong>These parameters (magnitudes and P(Up)) are FIXED</strong> to maintain the integrity of the return generating process. 
                Pool diversity is achieved through selective base sampling, not parameter manipulation.</p>
            </div>
        `;
        
        container.innerHTML = html;
    },

    // === CALIBRATION TAB ===
    renderCalibration: function() {
        const container = document.getElementById('calibrationContent');
        if (!container) return;
        
        const sp500 = Config.sp500Monthly;
        
        let html = `
            <div class="info-box" style="margin-bottom: 20px;">
                <h4>Each Period = One Month</h4>
                <p>Our simulation treats each period as one month of trading. The S&P 500 monthly benchmarks below 
                are derived from historical data (1950-2023). The pool selection algorithm tries to match these characteristics.</p>
            </div>
            
            <h3>📈 S&P 500 Monthly Benchmarks (1950-2023)</h3>
            <div class="benchmark-grid">
                <div class="benchmark-card">
                    <div class="benchmark-value">${(sp500.totalReturn.mean * 100).toFixed(1)}%</div>
                    <div class="benchmark-label">Mean Monthly Return</div>
                    <div class="benchmark-desc">SD: ${(sp500.totalReturn.std * 100).toFixed(1)}%</div>
                </div>
                <div class="benchmark-card">
                    <div class="benchmark-value">${(sp500.probPositive * 100).toFixed(0)}%</div>
                    <div class="benchmark-label">Prob. Positive Month</div>
                    <div class="benchmark-desc">~60% of months are gains</div>
                </div>
                <div class="benchmark-card">
                    <div class="benchmark-value">${(sp500.volatility.mean * 100).toFixed(1)}%</div>
                    <div class="benchmark-label">Monthly Volatility</div>
                    <div class="benchmark-desc">SD of period returns</div>
                </div>
                <div class="benchmark-card">
                    <div class="benchmark-value">${(sp500.maxDrawdown.mean * 100).toFixed(0)}%</div>
                    <div class="benchmark-label">Avg Monthly Drawdown</div>
                    <div class="benchmark-desc">Peak-to-trough within month</div>
                </div>
                <div class="benchmark-card">
                    <div class="benchmark-value">${(sp500.meanAbsChg.mean * 100).toFixed(1)}%</div>
                    <div class="benchmark-label">Mean Abs Change</div>
                    <div class="benchmark-desc">Per period price change</div>
                </div>
                <div class="benchmark-card">
                    <div class="benchmark-value">${(sp500.priceRange.mean * 100).toFixed(0)}%</div>
                    <div class="benchmark-label">Monthly Price Range</div>
                    <div class="benchmark-desc">Max - Min within month</div>
                </div>
            </div>
        `;
        
        // Add comparison if data exists
        if (this.data && this.data.sp500Comparison) {
            html += this.renderSP500Comparison();
        } else {
            html += `
                <div class="info-box" style="margin-top: 30px;">
                    <p><strong>Generate a pool</strong> to see how it compares to S&P 500 benchmarks.</p>
                </div>
            `;
        }
        
        container.innerHTML = html;
    },

    renderSP500Comparison: function() {
        const comp = this.data.sp500Comparison;
        
        let html = `
            <h3 style="margin-top: 30px;">📊 Current Pool vs S&P 500 (Numerical Comparison)</h3>
            <p style="margin-bottom: 15px;">Lower MSE = better match. Match Score is 100 - (MSE×1000), capped at 0-100.</p>
            <table class="comparison-table">
                <thead>
                    <tr>
                        <th>Metric</th>
                        <th>Pool Mean</th>
                        <th>Pool SD</th>
                        <th>S&P 500 Mean</th>
                        <th>S&P 500 SD</th>
                        <th>Mean Diff</th>
                        <th>MSE</th>
                        <th>Match Score</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        const metrics = ['totalReturn', 'volatility', 'maxDrawdown', 'halfDiff', 'meanAbsChg'];
        const labels = ['Total Return', 'Volatility', 'Max Drawdown', 'Convexity', 'Mean Abs Chg'];
        
        for (let i = 0; i < metrics.length; i++) {
            const m = comp[metrics[i]];
            const scoreClass = m.matchScore >= 80 ? 'match-good' : m.matchScore >= 50 ? 'match-ok' : 'match-poor';
            
            html += `
                <tr>
                    <td><strong>${labels[i]}</strong></td>
                    <td>${Utils.formatPercent(m.pool.mean)}</td>
                    <td>${Utils.formatPercent(m.pool.std)}</td>
                    <td>${Utils.formatPercent(m.sp500.mean)}</td>
                    <td>${Utils.formatPercent(m.sp500.std)}</td>
                    <td>${m.meanDiff >= 0 ? '+' : ''}${Utils.formatPercent(m.meanDiff)}</td>
                    <td>${m.mse.toFixed(6)}</td>
                    <td class="${scoreClass}">${m.matchScore.toFixed(0)}/100</td>
                </tr>
            `;
        }
        
        // Prob positive (special case)
        const probDiff = comp.probPositive.pool - comp.probPositive.sp500;
        html += `
            <tr>
                <td><strong>Prob. Positive</strong></td>
                <td>${Utils.formatPercent(comp.probPositive.pool)}</td>
                <td>—</td>
                <td>${Utils.formatPercent(comp.probPositive.sp500)}</td>
                <td>—</td>
                <td>${probDiff >= 0 ? '+' : ''}${Utils.formatPercent(probDiff)}</td>
                <td>${(comp.probPositive.diff ** 2).toFixed(6)}</td>
                <td class="${comp.probPositive.diff < 0.1 ? 'match-good' : 'match-ok'}">${Math.max(0, 100 - comp.probPositive.diff * 500).toFixed(0)}/100</td>
            </tr>
        `;
        
        html += `</tbody></table>`;
        
        return html;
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
                        <div class="summary-stat-label">Subjects</div>
                    </div>
                    <div class="summary-stat">
                        <div class="summary-stat-value">${stats.matchDistance.mean.toFixed(3)}</div>
                        <div class="summary-stat-label">Avg P1/P2 Distance</div>
                        <div class="summary-stat-desc">Range: ${stats.matchDistance.min.toFixed(3)} - ${stats.matchDistance.max.toFixed(3)}</div>
                    </div>
                    <div class="summary-stat">
                        <div class="summary-stat-value">±${Utils.formatPercent(Math.abs(stats.returnNoise.std))}</div>
                        <div class="summary-stat-label">Return Noise SD</div>
                    </div>
                </div>
            </div>
            
            <div class="grid">
                <div class="card">
                    <h3>🌊 Price Path Distribution</h3>
                    <p class="chart-desc">Bands: 10th-90th and 25th-75th percentiles. Purple = median. All paths END at 1.0.</p>
                    <canvas id="poolOverviewChart" width="600" height="280"></canvas>
                </div>
                <div class="card">
                    <h3>📊 Start Price Distribution</h3>
                    <p class="chart-desc">Since END=1.0, lower start price = higher return. Green = gain, Red = loss.</p>
                    <canvas id="endPriceDistChart" width="600" height="280"></canvas>
                </div>
            </div>
            
            <div class="card" style="margin-top: 20px;">
                <h3>🎯 Feature Distributions vs S&P 500</h3>
                <p class="chart-desc">Orange dashed line = S&P 500 monthly benchmark. Purple = pool mean.</p>
                <div class="feature-dist-grid">
                    <div class="feature-dist-item">
                        <canvas id="returnDistChart" width="280" height="200"></canvas>
                        <div class="feature-dist-label">Total Return</div>
                    </div>
                    <div class="feature-dist-item">
                        <canvas id="volDistChart" width="280" height="200"></canvas>
                        <div class="feature-dist-label">Volatility (SD)</div>
                    </div>
                    <div class="feature-dist-item">
                        <canvas id="drawdownDistChart" width="280" height="200"></canvas>
                        <div class="feature-dist-label">Max Drawdown</div>
                    </div>
                    <div class="feature-dist-item">
                        <canvas id="halfDiffDistChart" width="280" height="200"></canvas>
                        <div class="feature-dist-label">Convexity</div>
                    </div>
                </div>
            </div>
            
            <div class="card" style="margin-top: 20px;">
                <h3>🔍 Feature Representatives (Low / Medium / High)</h3>
                <p class="chart-desc">Example paths from different parts of each feature distribution. Shows pool diversity.</p>
                <div id="featureRepresentatives"></div>
            </div>
            
            <div class="card" style="margin-top: 20px;">
                <h3>📈 S&P 500 Comparison</h3>
                ${this.renderSP500Comparison()}
            </div>
            
            <div class="card" style="margin-top: 20px;">
                <h3>📋 Full Feature Statistics</h3>
                <table class="feature-stats">
                    <thead>
                        <tr>
                            <th>Feature</th>
                            <th>P1 Mean</th>
                            <th>P1 SD</th>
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
        
        setTimeout(() => {
            this.drawPoolCharts();
            this.drawFeatureDistributions();
            this.drawFeatureRepresentatives();
            this.fillPoolFeatureStats();
        }, 50);
    },

    drawPoolCharts: function() {
        const overviewCanvas = document.getElementById('poolOverviewChart');
        if (overviewCanvas) Charts.drawPoolOverview(overviewCanvas, this.data.pool);
        
        const distCanvas = document.getElementById('endPriceDistChart');
        if (distCanvas) Charts.drawEndPriceDistribution(distCanvas, this.data.pool);
    },

    drawFeatureDistributions: function() {
        const pool = this.data.pool;
        const sp500 = Config.sp500Monthly;
        
        // Total Return
        Charts.drawHistogram(document.getElementById('returnDistChart'), 
            pool.map(b => b.P1.features.totalReturn), {
                title: 'Total Return',
                benchmark: sp500.totalReturn.mean,
                benchmarkLabel: 'S&P 500'
            });
        
        // Volatility
        Charts.drawHistogram(document.getElementById('volDistChart'), 
            pool.map(b => b.P1.features.vol), {
                title: 'Volatility',
                benchmark: sp500.volatility.mean,
                benchmarkLabel: 'S&P 500'
            });
        
        // Drawdown
        Charts.drawHistogram(document.getElementById('drawdownDistChart'), 
            pool.map(b => b.P1.features.maxDrawdown), {
                title: 'Max Drawdown',
                benchmark: sp500.maxDrawdown.mean,
                benchmarkLabel: 'S&P 500'
            });
        
        // Convexity
        Charts.drawHistogram(document.getElementById('halfDiffDistChart'), 
            pool.map(b => b.P1.features.halfDiff), {
                title: 'Convexity',
                benchmark: sp500.halfDiff.mean,
                benchmarkLabel: 'S&P 500'
            });
    },

    drawFeatureRepresentatives: function() {
        const container = document.getElementById('featureRepresentatives');
        if (!container) return;
        
        const features = ['totalReturn', 'halfDiff', 'maxDrawdown', 'vol'];
        const labels = ['Total Return', 'Convexity (halfDiff)', 'Max Drawdown', 'Volatility'];
        
        let html = '';
        
        for (let f = 0; f < features.length; f++) {
            const reps = Generator.getFeatureRepresentatives(this.data.pool, features[f], 3);
            
            html += `
                <div class="feature-rep-section">
                    <h4>${labels[f]}</h4>
                    <div class="feature-rep-row">
            `;
            
            for (const rep of reps) {
                const val = rep.base.P1.features[features[f]];
                html += `
                    <div class="feature-rep-item">
                        <div class="feature-rep-label">${rep.label} (${rep.binPercent}%)</div>
                        <canvas id="rep_${features[f]}_${rep.label}" width="150" height="100"></canvas>
                        <div class="feature-rep-value">${features[f]}: ${this.formatFeatureValue(features[f], val)}</div>
                        <div class="feature-rep-range">Range: ${this.formatFeatureValue(features[f], rep.range.min)} to ${this.formatFeatureValue(features[f], rep.range.max)}</div>
                    </div>
                `;
            }
            
            html += '</div></div>';
        }
        
        container.innerHTML = html;
        
        // Draw mini charts
        setTimeout(() => {
            for (let f = 0; f < features.length; f++) {
                const reps = Generator.getFeatureRepresentatives(this.data.pool, features[f], 3);
                for (const rep of reps) {
                    const canvas = document.getElementById(`rep_${features[f]}_${rep.label}`);
                    if (canvas) {
                        const isGood = (features[f] === 'totalReturn' && rep.label === 'High') ||
                                       (features[f] === 'halfDiff' && rep.label === 'High') ||
                                       (features[f] === 'maxDrawdown' && rep.label === 'Low') ||
                                       (features[f] === 'vol' && rep.label === 'Medium');
                        Charts.drawMini(canvas, rep.base.P1.prices, {
                            color: Config.colors.p1,
                            background: isGood ? '#f0fdf4' : '#fff'
                        });
                    }
                }
            }
        }, 20);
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
        
        const allPreReturns = this.data.subjectStatistics.returnDistribution.preMean;
        const percentileRank = this.computePercentileRank(preAvgReturn, allPreReturns);
        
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
                    <div class="summary-stat-label">Percentile</div>
                    <div class="summary-stat-desc">vs ${this.data.subjects.length} subjects</div>
                </div>
            </div>
            
            <div class="info-box" style="margin: 15px 0;">
                <p><strong>Percentile calculation:</strong> Average total return across this subject's ${preTasks.length} pre-intervention tasks, 
                compared to all ${this.data.subjects.length} subjects. The ${percentileRank.toFixed(0)}th percentile means this subject 
                sees paths with higher average returns than ${percentileRank.toFixed(0)}% of subjects.</p>
            </div>
            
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
                        ${task.baseId}<br>
                        <span class="badge badge-p1">P1</span> ${Utils.formatPercent(task.totalReturn)}
                    </div>
                </div>
            `;
        }
        
        html += `</div></div><div class="task-block post"><h4>Post-Intervention (P2)</h4><div class="mini-charts-grid">`;
        
        for (let i = 0; i < postTasks.length; i++) {
            const task = postTasks[i];
            html += `
                <div class="mini-chart-wrapper">
                    <canvas id="postTask${i}" width="140" height="100"></canvas>
                    <div class="mini-chart-label">
                        ${task.baseId}<br>
                        <span class="badge badge-p2">P2</span> ${Utils.formatPercent(task.totalReturn)}
                    </div>
                </div>
            `;
        }
        
        html += '</div></div></div>';
        document.getElementById('subjectInfo').innerHTML = html;
        
        // Draw charts
        let allPrices = [];
        for (const task of [...preTasks, ...postTasks]) allPrices = allPrices.concat(task.prices);
        const priceMin = Math.min(...allPrices) * 0.95;
        const priceMax = Math.max(...allPrices) * 1.05;
        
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
    handleBaseSelect: function(e) {
        const baseId = e.target.value;
        if (!baseId || !this.data) return;
        const base = this.data.pool.find(b => b.id === baseId);
        if (!base) return;
        
        const canvas = document.getElementById('comparisonChart');
        Charts.drawComparison(canvas, base.P1.prices, base.P2.prices);
        this.updateBaseFeatures(base);
    },

    updateBaseFeatures: function(base) {
        const returnDiff = base.P2.features.totalReturn - base.P1.features.totalReturn;
        
        let html = `
            <h4>Feature Comparison: ${base.id}</h4>
            <div class="info-box" style="margin-bottom: 15px;">
                <p><strong>Match Distance:</strong> ${base.matchDistance.toFixed(4)} (lower = more similar shapes)</p>
                <p><strong>Return Difference:</strong> ${returnDiff >= 0 ? '+' : ''}${Utils.formatPercent(returnDiff)} 
                (P2 has intentional noise: ${(base.P2.returnNoise * 100).toFixed(2)}%)</p>
            </div>
            <table class="feature-stats">
                <thead><tr><th>Feature</th><th>P1</th><th>P2</th><th>Diff</th></tr></thead>
                <tbody>
        `;
        
        for (const fname of Features.getAllNames()) {
            const p1Val = base.P1.features[fname];
            const p2Val = base.P2.features[fname];
            const diff = p2Val - p1Val;
            html += `
                <tr>
                    <td>${fname}</td>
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
            this.showAlert('Select two bases', 'error');
            return;
        }
        
        const base1 = this.data.pool.find(b => b.id === base1Id);
        const base2 = this.data.pool.find(b => b.id === base2Id);
        if (!base1 || !base2) return;
        
        Charts.drawMultiComparison(document.getElementById('compareChart'), base1, base2);
    },

    populateSelectors: function() {
        if (!this.data) return;
        
        const baseOptions = this.data.pool.map(b => 
            `<option value="${b.id}">${b.id} (Return: ${Utils.formatPercent(b.totalReturn)})</option>`
        ).join('');
        
        document.getElementById('baseSelect').innerHTML = '<option value="">Select a base...</option>' + baseOptions;
        document.getElementById('compareBase1').innerHTML = '<option value="">Select...</option>' + baseOptions;
        document.getElementById('compareBase2').innerHTML = '<option value="">Select...</option>' + baseOptions;
        
        const subjectOptions = this.data.subjects.slice(0, 100).map(s => 
            `<option value="${s.subjectId}">${s.subjectId}</option>`
        ).join('');
        
        document.getElementById('subjectSelect').innerHTML = 
            '<option value="">Select subject...</option>' + subjectOptions;
    },

    updateStatistics: function() {
        if (!this.data) return;
        
        const stats = this.data.poolStatistics;
        
        document.getElementById('statistics').innerHTML = `
            <div class="summary-grid">
                <div class="summary-stat">
                    <div class="summary-stat-value">${stats.poolSize}</div>
                    <div class="summary-stat-label">Bases</div>
                </div>
                <div class="summary-stat">
                    <div class="summary-stat-value">${this.data.subjects.length}</div>
                    <div class="summary-stat-label">Subjects</div>
                </div>
                <div class="summary-stat">
                    <div class="summary-stat-value">${stats.matchDistance.mean.toFixed(3)}</div>
                    <div class="summary-stat-label">Avg Match Dist</div>
                </div>
                <div class="summary-stat">
                    <div class="summary-stat-value">${this.data.metadata.generationTime}s</div>
                    <div class="summary-stat-label">Gen Time</div>
                </div>
            </div>
        `;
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
            this.renderCalibration();
            this.showAlert(`Loaded ${this.data.pool.length} bases`, 'success');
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
        const percentFeatures = ['totalReturn', 'halfDiff', 'meanAbsChg', 'lastNTrend', 'vol', 'maxDrawdown', 'priceRange', 'largestDrop', 'largestGain'];
        if (percentFeatures.includes(fname)) return Utils.formatPercent(value);
        if (['maxPosition', 'minPosition'].includes(fname)) return value.toFixed(2);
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
