/**
 * charts.js - Canvas-based chart visualization
 */

const Charts = {
    drawPath: function(canvas, prices, options = {}) {
        const ctx = canvas.getContext('2d');
        const { width, height } = canvas;
        const color = options.color || Config.colors.p1;
        const padding = options.padding || { top: 20, right: 20, bottom: 30, left: 50 };
        
        const priceMin = options.priceMin ?? Math.min(...prices) * 0.95;
        const priceMax = options.priceMax ?? Math.max(...prices) * 1.05;
        
        ctx.fillStyle = options.background || 'white';
        ctx.fillRect(0, 0, width, height);
        
        const chartLeft = padding.left;
        const chartRight = width - padding.right;
        const chartTop = padding.top;
        const chartBottom = height - padding.bottom;
        const chartWidth = chartRight - chartLeft;
        const chartHeight = chartBottom - chartTop;
        
        // Grid
        ctx.strokeStyle = Config.colors.grid;
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = chartTop + (chartHeight * i / 4);
            ctx.beginPath();
            ctx.moveTo(chartLeft, y);
            ctx.lineTo(chartRight, y);
            ctx.stroke();
        }
        
        // Reference line at 1.0 (end price)
        if (priceMin < 1 && priceMax > 1) {
            const y = chartTop + chartHeight * (priceMax - 1) / (priceMax - priceMin);
            ctx.strokeStyle = '#9ca3af';
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(chartLeft, y);
            ctx.lineTo(chartRight, y);
            ctx.stroke();
            ctx.setLineDash([]);
        }
        
        // Price path
        ctx.strokeStyle = color;
        ctx.lineWidth = options.lineWidth || 2;
        ctx.beginPath();
        for (let i = 0; i < prices.length; i++) {
            const x = chartLeft + (chartWidth * i / (prices.length - 1));
            const y = chartTop + chartHeight * (priceMax - prices[i]) / (priceMax - priceMin);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    },

    drawComparison: function(canvas, p1Prices, p2Prices, options = {}) {
        const ctx = canvas.getContext('2d');
        const { width, height } = canvas;
        const padding = { top: 30, right: 20, bottom: 40, left: 50 };
        
        const allPrices = [...p1Prices, ...p2Prices];
        const priceMin = Math.min(...allPrices) * 0.95;
        const priceMax = Math.max(...allPrices) * 1.05;
        
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, width, height);
        
        const chartLeft = padding.left;
        const chartRight = width - padding.right;
        const chartTop = padding.top;
        const chartBottom = height - padding.bottom;
        const chartWidth = chartRight - chartLeft;
        const chartHeight = chartBottom - chartTop;
        
        // Grid
        ctx.strokeStyle = Config.colors.grid;
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = chartTop + (chartHeight * i / 4);
            ctx.beginPath();
            ctx.moveTo(chartLeft, y);
            ctx.lineTo(chartRight, y);
            ctx.stroke();
        }
        
        // Reference at 1.0
        if (priceMin < 1 && priceMax > 1) {
            const y = chartTop + chartHeight * (priceMax - 1) / (priceMax - priceMin);
            ctx.strokeStyle = '#9ca3af';
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(chartLeft, y);
            ctx.lineTo(chartRight, y);
            ctx.stroke();
            ctx.setLineDash([]);
            
            ctx.fillStyle = '#9ca3af';
            ctx.font = '10px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('End = 1.0', chartRight - 50, y - 5);
        }
        
        const drawLine = (prices, color) => {
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < prices.length; i++) {
                const x = chartLeft + (chartWidth * i / (prices.length - 1));
                const y = chartTop + chartHeight * (priceMax - prices[i]) / (priceMax - priceMin);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        };
        
        drawLine(p1Prices, Config.colors.p1);
        drawLine(p2Prices, Config.colors.p2);
        
        // Y-axis labels
        ctx.fillStyle = Config.colors.text;
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 4; i++) {
            const val = priceMax - (priceMax - priceMin) * i / 4;
            const y = chartTop + (chartHeight * i / 4);
            ctx.fillText(val.toFixed(2), chartLeft - 5, y + 4);
        }
        
        // Legend
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = Config.colors.p1;
        ctx.fillRect(chartLeft, 8, 20, 3);
        ctx.fillStyle = Config.colors.text;
        ctx.fillText('P1 (Pre)', chartLeft + 25, 13);
        
        ctx.fillStyle = Config.colors.p2;
        ctx.fillRect(chartLeft + 90, 8, 20, 3);
        ctx.fillStyle = Config.colors.text;
        ctx.fillText('P2 (Post)', chartLeft + 115, 13);
        
        // Return labels
        const p1Return = ((p1Prices[p1Prices.length-1] / p1Prices[0]) - 1) * 100;
        const p2Return = ((p2Prices[p2Prices.length-1] / p2Prices[0]) - 1) * 100;
        ctx.textAlign = 'right';
        ctx.fillText(`P1: ${p1Return >= 0 ? '+' : ''}${p1Return.toFixed(1)}%`, chartRight, 13);
        ctx.fillText(`P2: ${p2Return >= 0 ? '+' : ''}${p2Return.toFixed(1)}%`, chartRight, 26);
    },

    drawMultiComparison: function(canvas, base1, base2) {
        const ctx = canvas.getContext('2d');
        const { width, height } = canvas;
        const padding = { top: 30, right: 20, bottom: 40, left: 50 };
        
        const allPrices = [...base1.P1.prices, ...base1.P2.prices, ...base2.P1.prices, ...base2.P2.prices];
        const priceMin = Math.min(...allPrices) * 0.95;
        const priceMax = Math.max(...allPrices) * 1.05;
        
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, width, height);
        
        const chartLeft = padding.left;
        const chartRight = width - padding.right;
        const chartTop = padding.top;
        const chartBottom = height - padding.bottom;
        const chartWidth = chartRight - chartLeft;
        const chartHeight = chartBottom - chartTop;
        
        // Grid
        ctx.strokeStyle = Config.colors.grid;
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = chartTop + (chartHeight * i / 4);
            ctx.beginPath();
            ctx.moveTo(chartLeft, y);
            ctx.lineTo(chartRight, y);
            ctx.stroke();
        }
        
        const drawLine = (prices, color, dashed) => {
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.setLineDash(dashed ? [6, 3] : []);
            ctx.beginPath();
            for (let i = 0; i < prices.length; i++) {
                const x = chartLeft + (chartWidth * i / (prices.length - 1));
                const y = chartTop + chartHeight * (priceMax - prices[i]) / (priceMax - priceMin);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
            ctx.setLineDash([]);
        };
        
        drawLine(base1.P1.prices, Config.colors.p1, false);
        drawLine(base1.P2.prices, Config.colors.p2, false);
        drawLine(base2.P1.prices, Config.colors.p1, true);
        drawLine(base2.P2.prices, Config.colors.p2, true);
        
        // Legend
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = Config.colors.text;
        ctx.fillText(`${base1.id} (solid)`, chartLeft, 12);
        ctx.fillText(`${base2.id} (dashed)`, chartLeft + 100, 12);
    },

    drawMini: function(canvas, prices, options = {}) {
        const ctx = canvas.getContext('2d');
        const { width, height } = canvas;
        const color = options.color || Config.colors.p1;
        const padding = 5;
        
        const priceMin = options.priceMin ?? Math.min(...prices) * 0.98;
        const priceMax = options.priceMax ?? Math.max(...prices) * 1.02;
        
        ctx.fillStyle = options.background || 'white';
        ctx.fillRect(0, 0, width, height);
        
        const chartWidth = width - 2 * padding;
        const chartHeight = height - 2 * padding;
        
        // Reference at 1.0
        if (priceMin < 1 && priceMax > 1) {
            const y = padding + chartHeight * (priceMax - 1) / (priceMax - priceMin);
            ctx.strokeStyle = '#d1d5db';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(width - padding, y);
            ctx.stroke();
        }
        
        // Price path
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < prices.length; i++) {
            const x = padding + (chartWidth * i / (prices.length - 1));
            const y = padding + chartHeight * (priceMax - prices[i]) / (priceMax - priceMin);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    },

    drawPoolOverview: function(canvas, pool) {
        const ctx = canvas.getContext('2d');
        const { width, height } = canvas;
        const padding = { top: 30, right: 20, bottom: 40, left: 50 };
        
        let allPrices = [];
        for (const base of pool) allPrices = allPrices.concat(base.P1.prices);
        
        const priceMin = Math.min(...allPrices) * 0.95;
        const priceMax = Math.max(...allPrices) * 1.05;
        const numPeriods = pool[0].P1.prices.length;
        
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, width, height);
        
        const chartLeft = padding.left;
        const chartRight = width - padding.right;
        const chartTop = padding.top;
        const chartBottom = height - padding.bottom;
        const chartWidth = chartRight - chartLeft;
        const chartHeight = chartBottom - chartTop;
        
        // Compute percentile bands
        const bands = [];
        for (let t = 0; t < numPeriods; t++) {
            const pricesAtT = pool.map(b => b.P1.prices[t]);
            bands.push({
                p10: Utils.percentile(pricesAtT, 10),
                p25: Utils.percentile(pricesAtT, 25),
                p50: Utils.percentile(pricesAtT, 50),
                p75: Utils.percentile(pricesAtT, 75),
                p90: Utils.percentile(pricesAtT, 90)
            });
        }
        
        const getY = (price) => chartTop + chartHeight * (priceMax - price) / (priceMax - priceMin);
        const getX = (t) => chartLeft + (chartWidth * t / (numPeriods - 1));
        
        // 10-90 band
        ctx.fillStyle = Config.colors.confidence;
        ctx.beginPath();
        ctx.moveTo(getX(0), getY(bands[0].p10));
        for (let t = 1; t < numPeriods; t++) ctx.lineTo(getX(t), getY(bands[t].p10));
        for (let t = numPeriods - 1; t >= 0; t--) ctx.lineTo(getX(t), getY(bands[t].p90));
        ctx.closePath();
        ctx.fill();
        
        // 25-75 band
        ctx.fillStyle = Config.colors.range;
        ctx.beginPath();
        ctx.moveTo(getX(0), getY(bands[0].p25));
        for (let t = 1; t < numPeriods; t++) ctx.lineTo(getX(t), getY(bands[t].p25));
        for (let t = numPeriods - 1; t >= 0; t--) ctx.lineTo(getX(t), getY(bands[t].p75));
        ctx.closePath();
        ctx.fill();
        
        // Median
        ctx.strokeStyle = Config.colors.average;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(getX(0), getY(bands[0].p50));
        for (let t = 1; t < numPeriods; t++) ctx.lineTo(getX(t), getY(bands[t].p50));
        ctx.stroke();
        
        // Reference at 1.0
        if (priceMin < 1 && priceMax > 1) {
            ctx.strokeStyle = '#6b7280';
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(chartLeft, getY(1));
            ctx.lineTo(chartRight, getY(1));
            ctx.stroke();
            ctx.setLineDash([]);
        }
        
        // Y-axis
        ctx.fillStyle = Config.colors.text;
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 4; i++) {
            const val = priceMax - (priceMax - priceMin) * i / 4;
            ctx.fillText(val.toFixed(2), chartLeft - 5, chartTop + chartHeight * i / 4 + 4);
        }
        
        // X-axis
        ctx.textAlign = 'center';
        ctx.fillText('0', chartLeft, chartBottom + 15);
        ctx.fillText('Month', (chartLeft + chartRight) / 2, chartBottom + 30);
        ctx.fillText(String(numPeriods - 1), chartRight, chartBottom + 15);
        
        // Legend
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = Config.colors.range;
        ctx.fillRect(chartRight - 130, 8, 12, 12);
        ctx.fillStyle = Config.colors.text;
        ctx.fillText('25th-75th %ile', chartRight - 115, 17);
    },

    drawEndPriceDistribution: function(canvas, pool) {
        const ctx = canvas.getContext('2d');
        const { width, height } = canvas;
        const padding = { top: 30, right: 20, bottom: 50, left: 50 };
        
        // Get starting prices (since end=1.0, start price = 1/(1+totalReturn))
        const startPrices = pool.map(b => b.P1.prices[0]);
        
        const numBins = 15;
        const minPrice = Math.min(...startPrices);
        const maxPrice = Math.max(...startPrices);
        const binWidth = (maxPrice - minPrice) / numBins;
        
        const bins = new Array(numBins).fill(0);
        for (const price of startPrices) {
            const binIdx = Math.min(numBins - 1, Math.floor((price - minPrice) / binWidth));
            bins[binIdx]++;
        }
        const maxCount = Math.max(...bins);
        
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, width, height);
        
        const chartLeft = padding.left;
        const chartRight = width - padding.right;
        const chartTop = padding.top;
        const chartBottom = height - padding.bottom;
        const chartWidth = chartRight - chartLeft;
        const chartHeight = chartBottom - chartTop;
        
        const barW = chartWidth / numBins - 2;
        
        for (let i = 0; i < numBins; i++) {
            const x = chartLeft + i * (chartWidth / numBins) + 1;
            const barHeight = (bins[i] / maxCount) * chartHeight;
            const y = chartBottom - barHeight;
            const binCenter = minPrice + (i + 0.5) * binWidth;
            ctx.fillStyle = binCenter < 1 ? Config.colors.positive : Config.colors.negative;
            ctx.fillRect(x, y, barW, barHeight);
        }
        
        // Reference at 1.0
        if (minPrice < 1 && maxPrice > 1) {
            const x = chartLeft + ((1 - minPrice) / (maxPrice - minPrice)) * chartWidth;
            ctx.strokeStyle = '#374151';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(x, chartTop);
            ctx.lineTo(x, chartBottom);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#374151';
            ctx.font = '10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('End (1.0)', x, chartTop - 5);
        }
        
        // Labels
        ctx.fillStyle = Config.colors.text;
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(minPrice.toFixed(2), chartLeft, chartBottom + 15);
        ctx.fillText(maxPrice.toFixed(2), chartRight, chartBottom + 15);
        ctx.fillText('Start Price (End = 1.0)', (chartLeft + chartRight) / 2, chartBottom + 35);
    },

    /**
     * Draw histogram with S&P 500 benchmark line
     */
    drawHistogram: function(canvas, values, options = {}) {
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const { width, height } = canvas;
        const padding = { top: 30, right: 15, bottom: 40, left: 45 };
        
        const numBins = 12;
        const minVal = Math.min(...values);
        const maxVal = Math.max(...values);
        const range = maxVal - minVal || 0.001;
        const binWidth = range / numBins;
        
        const bins = new Array(numBins).fill(0);
        for (const val of values) {
            const binIdx = Math.min(numBins - 1, Math.floor((val - minVal) / binWidth));
            bins[binIdx]++;
        }
        const maxCount = Math.max(...bins);
        
        ctx.fillStyle = '#f9fafb';
        ctx.fillRect(0, 0, width, height);
        
        const chartLeft = padding.left;
        const chartRight = width - padding.right;
        const chartTop = padding.top;
        const chartBottom = height - padding.bottom;
        const chartWidth = chartRight - chartLeft;
        const chartHeight = chartBottom - chartTop;
        
        const barW = chartWidth / numBins - 1;
        
        // Draw bars
        for (let i = 0; i < numBins; i++) {
            const x = chartLeft + i * (chartWidth / numBins);
            const barHeight = maxCount > 0 ? (bins[i] / maxCount) * chartHeight : 0;
            const y = chartBottom - barHeight;
            
            ctx.fillStyle = Config.colors.p1;
            ctx.globalAlpha = 0.7;
            ctx.fillRect(x, y, barW, barHeight);
            ctx.globalAlpha = 1;
        }
        
        // S&P 500 Benchmark line - ALWAYS draw if provided
        if (options.benchmark !== undefined && options.benchmark !== null) {
            const benchX = chartLeft + ((options.benchmark - minVal) / range) * chartWidth;
            
            // Draw even if slightly outside range
            const clampedX = Math.max(chartLeft, Math.min(chartRight, benchX));
            
            ctx.strokeStyle = Config.colors.sp500;
            ctx.lineWidth = 3;
            ctx.setLineDash([6, 3]);
            ctx.beginPath();
            ctx.moveTo(clampedX, chartTop);
            ctx.lineTo(clampedX, chartBottom);
            ctx.stroke();
            ctx.setLineDash([]);
            
            // Label
            ctx.fillStyle = Config.colors.sp500;
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            const labelY = chartTop - 8;
            ctx.fillText(options.benchmarkLabel || 'S&P 500', clampedX, labelY);
            
            // Value
            ctx.font = '9px sans-serif';
            ctx.fillText(this.formatValue(options.benchmark), clampedX, labelY + 12);
        }
        
        // Pool mean line
        const poolMean = Utils.mean(values);
        const meanX = chartLeft + ((poolMean - minVal) / range) * chartWidth;
        ctx.strokeStyle = Config.colors.average;
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(meanX, chartTop + 20);
        ctx.lineTo(meanX, chartBottom);
        ctx.stroke();
        ctx.setLineDash([]);
        
        // X-axis labels
        ctx.fillStyle = Config.colors.text;
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.formatValue(minVal), chartLeft + 10, chartBottom + 12);
        ctx.fillText(this.formatValue(maxVal), chartRight - 10, chartBottom + 12);
        
        // Title
        if (options.title) {
            ctx.font = 'bold 11px sans-serif';
            ctx.fillStyle = Config.colors.axis;
            ctx.textAlign = 'left';
            ctx.fillText(options.title, chartLeft, 15);
        }
    },

    formatValue: function(v) {
        if (Math.abs(v) < 1) return (v * 100).toFixed(1) + '%';
        return v.toFixed(2);
    }
};
