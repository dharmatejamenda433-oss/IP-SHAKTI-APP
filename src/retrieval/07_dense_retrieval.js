import { generateQueryEmbedding } from "../embeddings/05_embedding_generation.js";
import { qdrantClient, COLLECTION_NAME } from "../vectorstore/06_qdrant_storage.js";

// Search Qdrant using query vector embedding!!!
export async function denseRetrieval(query, topK = 5) {
    // 1. Convert user query into embedding vector!!!
    const queryVector = await generateQueryEmbedding(query);

    // 2. Search Qdrant for top matching chunks!!!
    const result = await qdrantClient.query(COLLECTION_NAME, {
        query: queryVector,
        limit: topK,
        with_payload: true,
    });

    // 3. Return clean chunk results with similarity score!!!
    return result.points.map(point => ({
        id: point.payload.chunkId,
        source: point.payload.source,
        chunkIndex: point.payload.chunkIndex,
        text: point.payload.text,
        score: point.score,
    }));
}
