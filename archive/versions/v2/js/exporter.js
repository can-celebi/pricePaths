/**
 * exporter.js - Export functionality
 */

const Exporter = {
    toJSON: function(data) {
        return JSON.stringify(data, null, 2);
    },

    downloadJSON: function(data, filename = 'price-paths.json') {
        const json = this.toJSON(data);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    toCSV: function(data) {
        const lines = [];
        lines.push('=== POOL SUMMARY ===');
        lines.push('baseId,totalReturn,matchDistance,p1_halfDiff,p2_halfDiff,p1_maxDrawdown,p2_maxDrawdown');
        
        for (const base of data.pool) {
            lines.push([
                base.id,
                base.totalReturn.toFixed(4),
                base.matchDistance.toFixed(6),
                base.P1.features.halfDiff.toFixed(4),
                base.P2.features.halfDiff.toFixed(4),
                base.P1.features.maxDrawdown.toFixed(4),
                base.P2.features.maxDrawdown.toFixed(4)
            ].join(','));
        }
        
        lines.push('');
        lines.push('=== SUBJECT ASSIGNMENTS ===');
        lines.push('subjectId,base1,base2,base3,base4,base5,preOrder,postOrder');
        
        for (const subject of data.subjects) {
            lines.push([
                subject.subjectId,
                ...subject.assignedBases,
                '"' + subject.preTaskOrder.join('-') + '"',
                '"' + subject.postTaskOrder.join('-') + '"'
            ].join(','));
        }
        
        return lines.join('\n');
    },

    downloadCSV: function(data, filename = 'price-paths-summary.csv') {
        const csv = this.toCSV(data);
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    fromJSON: function(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            if (!data.pool || !data.subjects || !data.metadata) {
                throw new Error('Invalid data structure');
            }
            return data;
        } catch (e) {
            throw new Error('Failed to parse JSON: ' + e.message);
        }
    },

    loadFromFile: function(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = this.fromJSON(e.target.result);
                    resolve(data);
                } catch (err) {
                    reject(err);
                }
            };
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsText(file);
        });
    },

    getSizeInfo: function(data) {
        const json = this.toJSON(data);
        const sizeBytes = new Blob([json]).size;
        return {
            bytes: sizeBytes,
            kb: (sizeBytes / 1024).toFixed(1),
            mb: (sizeBytes / (1024 * 1024)).toFixed(2),
            poolSize: data.pool.length,
            numSubjects: data.subjects.length
        };
    }
};
