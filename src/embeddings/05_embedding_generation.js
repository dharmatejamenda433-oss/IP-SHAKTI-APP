import { pipeline } from "@huggingface/transformers";
import fs from "fs";
import path from "path";

const MODEL_NAME = "Xenova/bge-small-en-v1.5";
let extractorPromise = null;

// Load the local embedding model once and reuse it!!!
function getExtractor() {
    if (!extractorPromise) {
        extractorPromise = pipeline("feature-extraction", MODEL_NAME, {
            dtype: "fp32",
        });
    }
    return extractorPromise;
}

// Generate embeddings for all chunks locally (384 dimensions)!!!
export async function generateEmbeddings(chunks) {
    const chunksPath = path.resolve("data/chunks");

    // If no chunks array is passed, read files from data/chunks
    let docs = chunks;
    if (!docs) {
        const files = fs.readdirSync(chunksPath)
            .filter(file => file.endsWith(".json"));

        docs = [];
        for (const file of files) {
            const data = JSON.parse(
                fs.readFileSync(path.join(chunksPath, file), "utf-8")
            );
            docs.push(...data);
        }
    }

    const extractor = await getExtractor();
    const texts = docs.map(chunk => chunk.text);
    const batchSize = 32;
    const allVectors = [];

    for (let i = 0; i < texts.length; i += batchSize) {
        const batch = texts.slice(i, i + batchSize);
        console.log(`Embedding chunks ${i + 1} to ${i + batch.length} of ${texts.length}...`);

        const output = await extractor(batch, {
            pooling: "cls",
            normalize: true,
        });

        const vectors = output.tolist();
        allVectors.push(...vectors);
    }

    const embeddedChunks = docs.map((chunk, index) => ({
        ...chunk,
        embedding: allVectors[index],
    }));

    return embeddedChunks;
}

// Generate embedding for a user query locally!!!
export async function generateQueryEmbedding(query) {
    const extractor = await getExtractor();
    const prompt = `Represent this sentence for searching relevant passages: ${query}`;

    const output = await extractor(prompt, {
        pooling: "cls",
        normalize: true,
    });

    return output.tolist()[0];
}
