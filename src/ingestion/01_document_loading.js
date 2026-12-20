import fs from "fs";
import path from "path";

// Load all PDF files from data/pdfs!!!
export function loadDocuments() {
    const pdfPath = path.resolve("data/pdfs");
    if (!fs.existsSync(pdfPath)) {
        fs.mkdirSync(pdfPath, { recursive: true });
    }

    const files = fs.readdirSync(pdfPath)
        .filter(file => file.toLowerCase().endsWith(".pdf"));

    const documents = [];

    for (const file of files) {
        const buffer = fs.readFileSync(path.join(pdfPath, file));
        documents.push({
            filename: file,
            buffer
        });
    }

    return documents;
}

// Load newly uploaded PDF files from multer!!!
export function loadUploadedFiles(files) {
    const documents = [];

    for (const file of files) {
        const buffer = fs.readFileSync(file.path);
        documents.push({
            filename: path.basename(file.originalname),
            buffer
        });
    }

    return documents;
}
