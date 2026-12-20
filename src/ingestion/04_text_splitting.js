import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import fs from "fs";
import path from "path";

// Split cleaned texts into small chunks and save to data/chunks!!!
export async function splitDocuments(cleanedTexts) {
    const cleanedPath = path.resolve("data/cleaned");
    const chunksPath = path.resolve("data/chunks");

    if (!fs.existsSync(chunksPath)) {
        fs.mkdirSync(chunksPath, { recursive: true });
    }

    // If no array is passed, read files from data/cleaned!!!
    let docs = cleanedTexts;
    if (!docs) {
        const files = fs.readdirSync(cleanedPath)
            .filter(file => file.endsWith(".txt"));

        docs = files.map(file => ({
            filename: file,
            text: fs.readFileSync(path.join(cleanedPath, file), "utf-8")
        }));
    }

    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200
    });

    const allChunks = [];

    for (const doc of docs) {
        const baseName = path.parse(doc.filename).name;
        const smallDocs = await splitter.createDocuments(
            [doc.text],
            [{ source: doc.filename }]
        );

        const docChunks = smallDocs.map((chunk, index) => ({
            id: `${baseName}_chunk_${index}`,
            source: doc.filename,
            chunkIndex: index,
            text: chunk.pageContent
        }));

        const outputFile = path.join(chunksPath, `${baseName}.json`);
        fs.writeFileSync(outputFile, JSON.stringify(docChunks, null, 2), "utf-8");

        allChunks.push(...docChunks);
    }

    return allChunks;
}
