import { PDFParse } from "pdf-parse";
import fs from "fs";
import path from "path";

// Extract text from PDFs and save to data/extracted
export async function extractText(documents) {
    const extractedPath = path.resolve("data/extracted");
    if (!fs.existsSync(extractedPath)) {
        fs.mkdirSync(extractedPath, { recursive: true });
    }

    const extractedTexts = [];

    for (const doc of documents) {
        const pdfResult = new PDFParse({ data: doc.buffer });

        try {
            const text = await pdfResult.getText();

            extractedTexts.push({
                filename: doc.filename,
                text: text.text
            });

            const outputFile = path.join(
                extractedPath,
                path.parse(doc.filename).name + ".txt"
            );
            fs.writeFileSync(outputFile, text.text, "utf-8");
        } finally {
            await pdfResult.destroy();
        }
    }

    return extractedTexts;
}

