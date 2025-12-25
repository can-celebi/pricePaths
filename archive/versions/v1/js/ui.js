/**
 * ui.js - User interface management
 */

const UI = {
    data: null,

    init: function() {
        this.bindEvents();
        this.updateUIState();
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
            this.updatePoolOverview();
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
            seed: document.getElementById('seed').value || null
        };
    },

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
            <div class="grid" style="grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 20px;">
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
            <h4>Feature Statistics (P1 vs P2 Differences)</h4>
            <table class="feature-stats">
                <thead><tr><th>Feature</th><th>Tier</th><th>P1 Mean</th><th>P2 Mean</th><th>Avg |Diff|</th><th>Max |Diff|</th></tr></thead>
                <tbody>
        `;
        
        for (const fname of Features.getAllNames()) {
            const fstats = stats.features[fname];
            const tier = Features.getTier(fname);
            const diffClass = fstats.diff.mean > 0.01 ? 'diff-large' : 'diff-small';
            
            html += `
                <tr>
                    <td title="${Config.featureDescriptions[fname]}">${fname}</td>
                    <td>T${tier}</td>
                    <td>${this.formatFeatureValue(fname, fstats.p1.mean)}</td>
                    <td>${this.formatFeatureValue(fname, fstats.p2.mean)}</td>
                    <td class="${diffClass}">${this.formatFeatureValue(fname, fstats.diff.mean)}</td>
                    <td>${this.formatFeatureValue(fname, fstats.diff.max)}</td>
                </tr>
            `;
        }
        
        html += '</tbody></table>';
        document.getElementById('statistics').innerHTML = html;
    },

    updatePoolOverview: function() {
        if (!this.data) return;
        const overviewCanvas = document.getElementById('poolOverviewChart');
        if (overviewCanvas) Charts.drawPoolOverview(overviewCanvas, this.data.pool);
        const distCanvas = document.getElementById('endPriceDistChart');
        if (distCanvas) Charts.drawEndPriceDistribution(distCanvas, this.data.pool);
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
        let html = `
            <h4>Feature Comparison: ${base.id}</h4>
            <p>Match Distance: <strong>${base.matchDistance.toFixed(6)}</strong></p>
            <table class="feature-stats">
                <thead><tr><th>Feature</th><th>P1</th><th>P2</th><th>Difference</th></tr></thead>
                <tbody>
        `;
        
        for (const fname of Features.getAllNames()) {
            const p1Val = base.P1.features[fname];
            const p2Val = base.P2.features[fname];
            const diff = Math.abs(p1Val - p2Val);
            const diffClass = diff > 0.01 ? 'diff-large' : 'diff-small';
            
            html += `
                <tr>
                    <td title="${Config.featureDescriptions[fname]}">${fname}</td>
                    <td>${this.formatFeatureValue(fname, p1Val)}</td>
                    <td>${this.formatFeatureValue(fname, p2Val)}</td>
                    <td class="${diffClass}">${this.formatFeatureValue(fname, diff)}</td>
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
        const prePercentile = this.computePercentile(preAvgReturn, allPreReturns);
        
        let allPrices = [];
        for (const task of [...preTasks, ...postTasks]) allPrices = allPrices.concat(task.prices);
        const priceMin = Math.min(...allPrices) * 0.95;
        const priceMax = Math.max(...allPrices) * 1.05;
        
        let html = `
            <div class="subject-summary">
                <div class="summary-stat">
                    <div class="summary-stat-value">${Utils.formatPercent(preAvgReturn)}</div>
                    <div class="summary-stat-label">Avg Pre Return</div>
                </div>
                <div class="summary-stat">
                    <div class="summary-stat-value">${Utils.formatPercent(postAvgReturn)}</div>
                    <div class="summary-stat-label">Avg Post Return</div>
                </div>
                <div class="summary-stat">
                    <div class="summary-stat-value">${prePercentile.toFixed(0)}%ile</div>
                    <div class="summary-stat-label">vs Other Subjects</div>
                </div>
                <div class="summary-stat">
                    <div class="summary-stat-value">${subject.assignedBases.length}</div>
                    <div class="summary-stat-label">Tasks per Block</div>
                </div>
            </div>
            <h4>Assigned Bases</h4>
            <p style="font-size: 13px; color: #666; margin-bottom: 15px;">
                Bases: ${subject.assignedBases.join(', ')}<br>
                Pre order: ${subject.preTaskOrder.map(i => subject.assignedBases[i]).join(' → ')}<br>
                Post order: ${subject.postTaskOrder.map(i => subject.assignedBases[i]).join(' → ')}
            </p>
            <div class="task-row">
                <div class="task-block pre">
                    <h4>Pre-Intervention (P1 versions)</h4>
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
                    <h4>Post-Intervention (P2 versions)</h4>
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
                <thead><tr><th>Base</th><th>Pre #</th><th>Post #</th><th>Return</th><th>P1 halfDiff</th><th>P2 halfDiff</th></tr></thead>
                <tbody>
        `;
        
        for (let i = 0; i < subject.assignedBases.length; i++) {
            const baseIdx = subject.baseIndices[i];
            const base = this.data.pool[baseIdx];
            const preTaskNum = subject.preTaskOrder.indexOf(i) + 1;
            const postTaskNum = subject.postTaskOrder.indexOf(i) + 1;
            
            html += `
                <tr>
                    <td>${base.id}</td>
                    <td>${preTaskNum}</td>
                    <td>${postTaskNum}</td>
                    <td>${Utils.formatPercent(base.totalReturn)}</td>
                    <td>${Utils.formatPercent(base.P1.features.halfDiff)}</td>
                    <td>${Utils.formatPercent(base.P2.features.halfDiff)}</td>
                </tr>
            `;
        }
        
        html += '</tbody></table>';
        document.getElementById('subjectInfo').innerHTML = html;
        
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

    computePercentile: function(value, arr) {
        const sorted = arr.slice().sort((a, b) => a - b);
        let count = 0;
        for (const v of sorted) { if (v <= value) count++; }
        return (count / sorted.length) * 100;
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
            this.updatePoolOverview();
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
        return Math.round(value).toString();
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
