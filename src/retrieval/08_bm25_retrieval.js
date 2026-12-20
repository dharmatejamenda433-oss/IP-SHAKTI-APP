import fs from "fs";
import path from "path";

// Load all saved chunks from data/chunks!!!
function loadAllChunks() {
    const chunksPath = path.resolve("data/chunks");
    if (!fs.existsSync(chunksPath)) {
        return [];
    }

    const files = fs.readdirSync(chunksPath)
        .filter(file => file.endsWith(".json"));

    const chunks = [];
    for (const file of files) {
        const data = JSON.parse(
            fs.readFileSync(path.join(chunksPath, file), "utf-8")
        );
        chunks.push(...data);
    }

    return chunks;
}

// Break text into lowercase alphanumeric words!!!
function tokenize(text) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter(Boolean);
}

// Search chunks using BM25 keyword matching!!!
export function bm25Retrieval(query, topK = 5) {
    const chunks = loadAllChunks();
    if (chunks.length === 0) {
        return [];
    }

    const queryTokens = [...new Set(tokenize(query))];
    if (queryTokens.length === 0) {
        return [];
    }

    // Standard BM25 parameters
    const k1 = 1.5;
    const b = 0.75;

    // 1. Tokenize every chunk and count word frequencies
    const docs = chunks.map(chunk => {
        const tokens = tokenize(chunk.text);
        const termFreq = new Map();

        for (const word of tokens) {
            termFreq.set(word, (termFreq.get(word) || 0) + 1);
        }

        return {
            chunk,
            length: tokens.length,
            termFreq,
        };
    });

    const totalDocs = docs.length;
    const avgDocLength = docs.reduce((sum, doc) => sum + doc.length, 0) / totalDocs;

    // 2. Count how many documents contain each query word (df)
    const docFreq = new Map();
    for (const term of queryTokens) {
        let count = 0;
        for (const doc of docs) {
            if (doc.termFreq.has(term)) {
                count++;
            }
        }
        docFreq.set(term, count);
    }

    // 3. Calculate BM25 score for every chunk
    const scored = [];
    for (const doc of docs) {
        let score = 0;

        for (const term of queryTokens) {
            const tf = doc.termFreq.get(term) || 0;
            if (tf === 0) continue;

            const df = docFreq.get(term) || 0;
            const idf = Math.log((totalDocs - df + 0.5) / (df + 0.5) + 1);
            const tfNorm = (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (doc.length / avgDocLength)));

            score += idf * tfNorm;
        }

        if (score > 0) {
            scored.push({
                id: doc.chunk.id,
                source: doc.chunk.source,
                chunkIndex: doc.chunk.chunkIndex,
                text: doc.chunk.text,
                score,
            });
        }
    }

    // 4. Sort highest score first and return topK results
    return scored
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);
}
