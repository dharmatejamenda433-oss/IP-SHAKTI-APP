// Combine dense and BM25 results using Reciprocal Rank Fusion (RRF)!!!
export function rrfFusion(denseResults, bm25Results, topK = 5, k = 60) {
    const scoreMap = new Map();

    // Add RRF score from each ranked list
    function addResults(results) {
        for (let i = 0; i < results.length; i++) {
            const doc = results[i];
            const rank = i + 1;
            const rrfScore = 1 / (k + rank);

            if (!scoreMap.has(doc.id)) {
                scoreMap.set(doc.id, {
                    id: doc.id,
                    source: doc.source,
                    chunkIndex: doc.chunkIndex,
                    text: doc.text,
                    score: 0,
                });
            }

            scoreMap.get(doc.id).score += rrfScore;
        }
    }

    addResults(denseResults);
    addResults(bm25Results);

    // Sort highest RRF score first and return topK results
    return Array.from(scoreMap.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);
}
