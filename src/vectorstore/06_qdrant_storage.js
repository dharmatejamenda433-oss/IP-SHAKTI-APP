import "dotenv/config";
import crypto from "crypto";
import { QdrantClient } from "@qdrant/js-client-rest";

const QDRANT_URL = process.env.QDRANT_URL || "http://localhost:6333";
export const COLLECTION_NAME = process.env.QDRANT_COLLECTION || "ip_shakti_docs";
const VECTOR_SIZE = 384; // Matches Xenova/bge-small-en-v1.5!!!

export const qdrantClient = new QdrantClient({
    url: QDRANT_URL,
    apiKey: process.env.QDRANT_API_KEY || undefined,
});

// Convert chunk id into a unique UUID for Qdrant!!!
function toPointId(chunkId) {
    const hash = crypto.createHash("md5").update(chunkId).digest("hex");
    return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-${hash.slice(12, 16)}-${hash.slice(16, 20)}-${hash.slice(20, 32)}`;
}

// Create Qdrant collection if it does not exist!!!
export async function ensureCollection() {
    const response = await qdrantClient.getCollections();
    const exists = response.collections.some(c => c.name === COLLECTION_NAME);

    if (!exists) {
        await qdrantClient.createCollection(COLLECTION_NAME, {
            vectors: {
                size: VECTOR_SIZE,
                distance: "Cosine",
            },
        });
        console.log(`Created Qdrant collection: ${COLLECTION_NAME}`);
    }
}

// Check if a PDF is already stored in Qdrant!!!
export async function isDocumentStored(filename) {
    await ensureCollection();

    const result = await qdrantClient.scroll(COLLECTION_NAME, {
        filter: {
            must: [
                {
                    key: "source",
                    match: { value: filename },
                },
            ],
        },
        limit: 1,
        with_payload: false,
        with_vector: false,
    });

    return result.points.length > 0;
}

// Store embedded chunks in Qdrant in batches!!!
export async function storeEmbeddings(embeddedChunks) {
    await ensureCollection();

    const validChunks = embeddedChunks.filter(
        chunk => Array.isArray(chunk.embedding) && chunk.embedding.length === VECTOR_SIZE
    );

    if (validChunks.length === 0) {
        throw new Error("No valid embeddings found to store in Qdrant");
    }

    const batchSize = 100;
    let totalStored = 0;

    for (let i = 0; i < validChunks.length; i += batchSize) {
        const batch = validChunks.slice(i, i + batchSize);

        const points = batch.map(chunk => ({
            id: toPointId(chunk.id),
            vector: chunk.embedding,
            payload: {
                chunkId: chunk.id,
                source: chunk.source,
                chunkIndex: chunk.chunkIndex,
                text: chunk.text,
            },
        }));

        await qdrantClient.upsert(COLLECTION_NAME, {
            wait: true,
            points,
        });

        totalStored += points.length;
    }

    return {
        collectionName: COLLECTION_NAME,
        totalStored,
    };
}
