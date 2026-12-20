import fs from "fs";
import path from "path";

// Clean raw extracted text!!!
export function cleanText(text) {
    return text
        // Remove null and control characters
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
        // Normalize Windows line endings
        .replace(/\r\n/g, "\n")
        // Remove pdf-parse page markers like "-- 1 of 196 --"
        .replace(/^--\s*\d+\s+of\s+\d+\s*--$/gm, "")
        // Replace special PDF bullet symbols with standard dash
        .replace(/[\uF071\uF0A7■]/g, "- ")
        // Collapse extra spaces or tabs on each line
        .replace(/[ \t]+/g, " ")
        // Trim whitespace at start and end of each line
        .split("\n")
        .map(line => line.trim())
        .join("\n")
        // Collapse 3 or more newlines into 2
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

// Clean all extracted texts and save to data/cleaned!!!
export function cleanDocuments(extractedTexts) {
    const extractedPath = path.resolve("data/extracted");
    const cleanedPath = path.resolve("data/cleaned");

    if (!fs.existsSync(cleanedPath)) {
        fs.mkdirSync(cleanedPath, { recursive: true });
    }

    // If no array is passed, read files from data/extracted!!!
    let docs = extractedTexts;
    if (!docs) {
        const files = fs.readdirSync(extractedPath)
            .filter(file => file.endsWith(".txt"));

        docs = files.map(file => ({
            filename: file,
            text: fs.readFileSync(path.join(extractedPath, file), "utf-8")
        }));
    }

    const cleanedTexts = [];

    for (const doc of docs) {
        const cleaned = cleanText(doc.text);
        const outputFile = path.join(
            cleanedPath,
            path.parse(doc.filename).name + ".txt"
        );

        fs.writeFileSync(outputFile, cleaned, "utf-8");

        cleanedTexts.push({
            filename: doc.filename,
            text: cleaned
        });
    }

    return cleanedTexts;
}
