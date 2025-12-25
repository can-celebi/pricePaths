/**
 * charts.js - Canvas-based chart visualization
 */

const Charts = {
    drawPath: function(canvas, prices, options = {}) {
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
        const color = options.color || Config.colors.p1;
        const lineWidth = options.lineWidth || 2;
        const padding = options.padding || { top: 20, right: 20, bottom: 30, left: 50 };
        const priceMin = options.priceMin !== undefined ? options.priceMin : Math.min(...prices) * 0.95;
        const priceMax = options.priceMax !== undefined ? options.priceMax : Math.max(...prices) * 1.05;
        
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
        
        // Reference line at 1.0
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
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        
        for (let i = 0; i < prices.length; i++) {
            const x = chartLeft + (chartWidth * i / (prices.length - 1));
            const y = chartTop + chartHeight * (priceMax - prices[i]) / (priceMax - priceMin);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
        
        // Labels
        ctx.fillStyle = Config.colors.text;
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 4; i++) {
            const val = priceMax - (priceMax - priceMin) * i / 4;
            const y = chartTop + (chartHeight * i / 4);
            ctx.fillText(val.toFixed(2), chartLeft - 5, y + 4);
        }
        
        ctx.textAlign = 'center';
        ctx.fillText('0', chartLeft, chartBottom + 15);
        ctx.fillText(String(prices.length - 1), chartRight, chartBottom + 15);
    },

    drawComparison: function(canvas, p1Prices, p2Prices, options = {}) {
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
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
        
        // Reference line at 1.0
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
        ctx.fillStyle = Config.colors.p1;
        ctx.fillRect(chartLeft, 15 - 8, 20, 3);
        ctx.fillStyle = Config.colors.text;
        ctx.textAlign = 'left';
        ctx.fillText('P1 (Pre)', chartLeft + 25, 15);
        
        ctx.fillStyle = Config.colors.p2;
        ctx.fillRect(chartLeft + 100, 15 - 8, 20, 3);
        ctx.fillStyle = Config.colors.text;
        ctx.fillText('P2 (Post)', chartLeft + 125, 15);
        
        if (options.title) {
            ctx.font = 'bold 13px sans-serif';
            ctx.fillStyle = Config.colors.axis;
            ctx.textAlign = 'center';
            ctx.fillText(options.title, width / 2, 15);
        }
    },

    drawMultiComparison: function(canvas, base1, base2, options = {}) {
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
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
        
        // Reference line at 1.0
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
        }
        
        const drawLine = (prices, color, dashed) => {
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            if (dashed) ctx.setLineDash([6, 3]);
            else ctx.setLineDash([]);
            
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
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = Config.colors.p1;
        ctx.fillRect(chartLeft, 12, 15, 2);
        ctx.fillStyle = Config.colors.text;
        ctx.fillText(base1.id + ' P1', chartLeft + 20, 15);
        
        ctx.fillStyle = Config.colors.p2;
        ctx.fillRect(chartLeft + 80, 12, 15, 2);
        ctx.fillStyle = Config.colors.text;
        ctx.fillText(base1.id + ' P2', chartLeft + 100, 15);
        
        ctx.strokeStyle = Config.colors.p1;
        ctx.setLineDash([4, 2]);
        ctx.beginPath();
        ctx.moveTo(chartLeft + 170, 13);
        ctx.lineTo(chartLeft + 185, 13);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillText(base2.id + ' P1', chartLeft + 190, 15);
        
        ctx.strokeStyle = Config.colors.p2;
        ctx.setLineDash([4, 2]);
        ctx.beginPath();
        ctx.moveTo(chartLeft + 250, 13);
        ctx.lineTo(chartLeft + 265, 13);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillText(base2.id + ' P2', chartLeft + 270, 15);
    },

    drawMini: function(canvas, prices, options = {}) {
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
        const color = options.color || Config.colors.p1;
        const padding = 5;
        const priceMin = options.priceMin !== undefined ? options.priceMin : Math.min(...prices) * 0.98;
        const priceMax = options.priceMax !== undefined ? options.priceMax : Math.max(...prices) * 1.02;
        
        ctx.fillStyle = options.background || 'white';
        ctx.fillRect(0, 0, width, height);
        
        const chartLeft = padding;
        const chartRight = width - padding;
        const chartTop = padding;
        const chartBottom = height - padding;
        const chartWidth = chartRight - chartLeft;
        const chartHeight = chartBottom - chartTop;
        
        // Reference line at 1.0
        if (priceMin < 1 && priceMax > 1) {
            const y = chartTop + chartHeight * (priceMax - 1) / (priceMax - priceMin);
            ctx.strokeStyle = '#e5e7eb';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(chartLeft, y);
            ctx.lineTo(chartRight, y);
            ctx.stroke();
        }
        
        // Price path
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < prices.length; i++) {
            const x = chartLeft + (chartWidth * i / (prices.length - 1));
            const y = chartTop + chartHeight * (priceMax - prices[i]) / (priceMax - priceMin);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    },

    drawPoolOverview: function(canvas, pool, options = {}) {
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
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
        ctx.fillStyle = 'rgba(37, 99, 235, 0.1)';
        ctx.beginPath();
        ctx.moveTo(getX(0), getY(bands[0].p10));
        for (let t = 1; t < numPeriods; t++) ctx.lineTo(getX(t), getY(bands[t].p10));
        for (let t = numPeriods - 1; t >= 0; t--) ctx.lineTo(getX(t), getY(bands[t].p90));
        ctx.closePath();
        ctx.fill();
        
        // 25-75 band
        ctx.fillStyle = 'rgba(37, 99, 235, 0.2)';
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
            ctx.strokeStyle = '#9ca3af';
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(chartLeft, getY(1));
            ctx.lineTo(chartRight, getY(1));
            ctx.stroke();
            ctx.setLineDash([]);
        }
        
        // Labels
        ctx.fillStyle = Config.colors.text;
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 4; i++) {
            const val = priceMax - (priceMax - priceMin) * i / 4;
            const y = chartTop + (chartHeight * i / 4);
            ctx.fillText(val.toFixed(2), chartLeft - 5, y + 4);
        }
        
        ctx.textAlign = 'center';
        ctx.fillText('0', chartLeft, chartBottom + 15);
        ctx.fillText(String(numPeriods - 1), chartRight, chartBottom + 15);
        
        // Title
        ctx.font = 'bold 13px sans-serif';
        ctx.fillStyle = Config.colors.axis;
        ctx.fillText('Pool Overview: Distribution of Price Paths', width / 2, 15);
    },

    drawEndPriceDistribution: function(canvas, pool, options = {}) {
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
        const padding = { top: 30, right: 20, bottom: 40, left: 50 };
        const endPrices = pool.map(b => b.P1.prices[b.P1.prices.length - 1]);
        
        const numBins = 15;
        const minPrice = Math.min(...endPrices);
        const maxPrice = Math.max(...endPrices);
        const binWidth = (maxPrice - minPrice) / numBins;
        
        const bins = new Array(numBins).fill(0);
        for (const price of endPrices) {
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
        
        const barWidth = chartWidth / numBins - 2;
        
        for (let i = 0; i < numBins; i++) {
            const x = chartLeft + i * (chartWidth / numBins) + 1;
            const barHeight = (bins[i] / maxCount) * chartHeight;
            const y = chartBottom - barHeight;
            const binCenter = minPrice + (i + 0.5) * binWidth;
            ctx.fillStyle = binCenter >= 1 ? Config.colors.positive : Config.colors.negative;
            ctx.fillRect(x, y, barWidth, barHeight);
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
        }
        
        // Labels
        ctx.fillStyle = Config.colors.text;
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(minPrice.toFixed(2), chartLeft, chartBottom + 15);
        ctx.fillText(maxPrice.toFixed(2), chartRight, chartBottom + 15);
        ctx.fillText('End Price', (chartLeft + chartRight) / 2, chartBottom + 30);
        
        // Title
        ctx.font = 'bold 13px sans-serif';
        ctx.fillStyle = Config.colors.axis;
        ctx.fillText('End Price Distribution', width / 2, 15);
    }
};
