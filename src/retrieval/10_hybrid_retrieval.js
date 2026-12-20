import { denseRetrieval } from "./07_dense_retrieval.js";
import { bm25Retrieval } from "./08_bm25_retrieval.js";
import { rrfFusion } from "./09_rrf_fusion.js";

// Run dense and BM25 retrieval together and merge with RRF!!!
export async function hybridRetrieval(query, topK = 5) {
    const fetchLimit = topK * 2;

    // 1. Run Qdrant dense search and BM25 keyword search together
    const [denseResults, bm25Results] = await Promise.all([
        denseRetrieval(query, fetchLimit),
        Promise.resolve(bm25Retrieval(query, fetchLimit)),
    ]);

    // 2. Combine and re-rank both lists using RRF
    return rrfFusion(denseResults, bm25Results, topK);
}
