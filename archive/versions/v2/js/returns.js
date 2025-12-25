/**
 * returns.js - Generate return sequences using Zeisberger process
 */

const Returns = {
    /**
     * Generate a single return using Zeisberger magnitude selection
     */
    generateSingle: function(pUp, rng) {
        const mags = Config.zeisberger.magnitudes;
        const weights = Config.zeisberger.weights;
        
        // Select magnitude based on weights
        const r = rng();
        let cumsum = 0;
        let magnitude = mags[0];
        
        for (let i = 0; i < weights.length; i++) {
            cumsum += weights[i];
            if (r < cumsum) {
                magnitude = mags[i];
                break;
            }
        }
        
        // Determine direction
        return rng() < pUp ? magnitude : -magnitude;
    },
    
    /**
     * Generate a base (array of returns)
     */
    generateBase: function(periods, pUp, rng) {
        const returns = [];
        for (let i = 0; i < periods; i++) {
            returns.push(this.generateSingle(pUp, rng));
        }
        return returns;
    },
    
    /**
     * Compute total return (sum for simple returns)
     */
    totalReturn: function(returns) {
        return Utils.sum(returns);
    }
};
