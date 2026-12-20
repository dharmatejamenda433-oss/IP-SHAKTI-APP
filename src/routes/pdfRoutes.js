import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import { loadDocuments, loadUploadedFiles } from "../ingestion/01_document_loading.js";
import { extractText } from "../ingestion/02_text_extraction.js";
import { cleanDocuments } from "../ingestion/03_text_cleaning.js";
import { splitDocuments } from "../ingestion/04_text_splitting.js";
import { generateEmbeddings } from "../embeddings/05_embedding_generation.js";
import { storeEmbeddings, isDocumentStored } from "../vectorstore/06_qdrant_storage.js";
import { verifyToken, requireAdmin } from "../middleware/authMiddleware.js";
import { uploadLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

// Save uploaded PDFs into data/pdfs!!!
const pdfDir = path.resolve("data/pdfs");
if (!fs.existsSync(pdfDir)) {
    fs.mkdirSync(pdfDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, pdfDir);
    },
    filename: (req, file, cb) => {
        cb(null, path.basename(file.originalname));
    },
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (file.originalname.toLowerCase().endsWith(".pdf")) {
            cb(null, true);
        } else {
            cb(new Error("Only PDF files are allowed"));
        }
    },
});

// List all PDFs and their Qdrant / chunk status (Admin only)!!!
router.get("/list", verifyToken, requireAdmin, async (req, res) => {
    try {
        const files = fs.readdirSync(pdfDir)
            .filter(file => file.toLowerCase().endsWith(".pdf"));

        const chunksDir = path.resolve("data/chunks");
        const pdfList = [];

        for (const file of files) {
            const storedInQdrant = await isDocumentStored(file);
            const chunkFile = path.join(chunksDir, `${path.parse(file).name}.json`);

            let chunkCount = 0;
            if (fs.existsSync(chunkFile)) {
                const chunks = JSON.parse(fs.readFileSync(chunkFile, "utf-8"));
                chunkCount = chunks.length;
            }

            pdfList.push({
                filename: file,
                storedInQdrant,
                chunkCount,
            });
        }

        return res.status(200).json({
            totalPDFs: pdfList.length,
            files: pdfList,
        });
    } catch (error) {
        console.error("PDF list error:", error);
        return res.status(500).json({
            message: "Failed to list PDFs",
            error: error.message,
        });
    }
});

// Upload and process PDFs end-to-end (Admin only)!!!
router.post("/upload", verifyToken, requireAdmin, uploadLimiter, upload.any(), async (req, res) => {
    try {
        // 1. Load uploaded PDFs (or scan data/pdfs if no file attached)!!!
        const documents = req.files && req.files.length > 0
            ? loadUploadedFiles(req.files)
            : loadDocuments();

        if (documents.length === 0) {
            return res.status(400).json({
                message: "No PDF files found to process"
            });
        }

        // Skip PDFs already stored in Qdrant!!!
        const newDocuments = [];
        for (const doc of documents) {
            const alreadyStored = await isDocumentStored(doc.filename);
            if (!alreadyStored) {
                newDocuments.push(doc);
            }
        }

        if (newDocuments.length === 0) {
            return res.status(200).json({
                message: "All PDFs are already stored in Qdrant",
                totalPDFs: documents.length,
                newPDFs: 0,
                totalStored: 0
            });
        }

        // 2. Extract text from new PDFs!!!
        const extractedTexts = await extractText(newDocuments);

        // 3. Clean extracted text!!!
        const cleanedTexts = cleanDocuments(extractedTexts);

        // 4. Split cleaned text into chunks!!!
        const chunks = await splitDocuments(cleanedTexts);

        // 5. Generate embeddings for new chunks!!!
        const embeddedChunks = await generateEmbeddings(chunks);
        const validEmbeddings = embeddedChunks.filter(c => c.embedding?.length > 0).length;
        const emptyEmbeddings = embeddedChunks.length - validEmbeddings;
        const embeddingDimension = embeddedChunks[0]?.embedding?.length || 0;

        // 6. Store embeddings in Qdrant!!!
        const storageResult = await storeEmbeddings(embeddedChunks);

        // 7. Return processing results!!!
        return res.status(200).json({
            message: "PDF processing, embedding generation, and Qdrant storage completed successfully",

            totalPDFs: documents.length,
            newPDFs: newDocuments.length,
            processedFiles: newDocuments.map(doc => doc.filename),
            totalExtractedDocuments: extractedTexts.length,
            totalCleanedDocuments: cleanedTexts.length,
            totalChunks: chunks.length,
            totalEmbeddings: embeddedChunks.length,
            validEmbeddings,
            emptyEmbeddings,
            embeddingDimension,
            collectionName: storageResult.collectionName,
            totalStored: storageResult.totalStored
        });

    } catch (error) {
        console.error("PDF processing error:", error);

        return res.status(500).json({
            message: "PDF processing failed",
            error: error.message
        });
    }
});

export const pdfRoutes = router;
