/**
 * utils.js - Utility functions including seeded random number generator
 */

const Utils = {
    /**
     * Create a seeded random number generator (Mulberry32)
     * Returns a function that generates random numbers [0, 1)
     */
    createRNG: function(seed) {
        if (seed === null || seed === undefined || seed === '') {
            seed = Date.now();
        }
        if (typeof seed === 'string') {
            let hash = 0;
            for (let i = 0; i < seed.length; i++) {
                hash = ((hash << 5) - hash) + seed.charCodeAt(i);
                hash = hash & hash;
            }
            seed = Math.abs(hash);
        }
        
        let state = seed;
        return function() {
            state = (state + 0x6D2B79F5) | 0;
            let t = Math.imul(state ^ (state >>> 15), 1 | state);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    },

    /**
     * Shuffle array using provided RNG
     */
    shuffle: function(array, rng) {
        const result = array.slice();
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    },

    /**
     * Generate array [0, 1, 2, ..., n-1]
     */
    range: function(n) {
        return Array.from({ length: n }, (_, i) => i);
    },

    /**
     * Generate ID with prefix and zero-padded number
     */
    generateId: function(prefix, num, length = 4) {
        return prefix + String(num).padStart(length, '0');
    },

    // === STATISTICS ===
    sum: function(arr) {
        return arr.reduce((a, b) => a + b, 0);
    },

    mean: function(arr) {
        if (arr.length === 0) return 0;
        return this.sum(arr) / arr.length;
    },

    std: function(arr) {
        if (arr.length < 2) return 0;
        const avg = this.mean(arr);
        const squareDiffs = arr.map(value => Math.pow(value - avg, 2));
        return Math.sqrt(this.sum(squareDiffs) / (arr.length - 1));
    },

    min: function(arr) {
        return Math.min(...arr);
    },

    max: function(arr) {
        return Math.max(...arr);
    },

    percentile: function(arr, p) {
        if (arr.length === 0) return 0;
        const sorted = arr.slice().sort((a, b) => a - b);
        const idx = (p / 100) * (sorted.length - 1);
        const lower = Math.floor(idx);
        const upper = Math.ceil(idx);
        if (lower === upper) return sorted[lower];
        return sorted[lower] + (sorted[upper] - sorted[lower]) * (idx - lower);
    },

    // === FORMATTING ===
    formatPercent: function(value, decimals = 1) {
        return (value * 100).toFixed(decimals) + '%';
    },

    formatNumber: function(value, decimals = 2) {
        return Number(value).toFixed(decimals);
    }
};
