import { useEffect, useState } from "react";
import { getPdfList, uploadPdf } from "../api/api.js";

export function AdminPage() {
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadResult, setUploadResult] = useState(null);
    const [error, setError] = useState("");
    const [pdfList, setPdfList] = useState([]);
    const [loadingList, setLoadingList] = useState(false);

    async function fetchPdfs() {
        setLoadingList(true);
        try {
            const data = await getPdfList();
            setPdfList(data.files || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoadingList(false);
        }
    }

    useEffect(() => {
        fetchPdfs();
    }, []);

    async function handleUpload(e) {
        e.preventDefault();
        if (!selectedFile) return;

        setError("");
        setUploadResult(null);
        setUploading(true);

        try {
            const result = await uploadPdf(selectedFile);
            setUploadResult(result);
            setSelectedFile(null);
            e.target.reset();
            await fetchPdfs();
        } catch (err) {
            setError(err.message);
        } finally {
            setUploading(false);
        }
    }

    const totalChunksCount = pdfList.reduce((sum, p) => sum + (p.chunkCount || 0), 0);

    return (
        <div className="admin-layout">
            <div className="admin-hero-banner">
                <div>
                    <span className="banner-pill">Admin Knowledge Console</span>
                    <h2>Manage Patent Documents</h2>
                </div>
                <div className="admin-stats-row">
                    <div className="stat-box">
                        <span className="stat-num">{pdfList.length}</span>
                        <span className="stat-label">PDFs</span>
                    </div>
                    <div className="stat-box">
                        <span className="stat-num">{totalChunksCount}</span>
                        <span className="stat-label">Chunks</span>
                    </div>
                    <div className="stat-box">
                        <span className="stat-num">384d</span>
                        <span className="stat-label">BGE Vectors</span>
                    </div>
                </div>
            </div>

            <div className="card">
                <h2>Upload New PDF</h2>
                <p className="card-desc">
                    Uploading a PDF automatically runs extraction, cleaning, chunking, embedding generation, and stores vectors in Qdrant.
                </p>

                <form onSubmit={handleUpload} className="upload-form">
                    <input
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={e => setSelectedFile(e.target.files[0] || null)}
                        disabled={uploading}
                    />
                    <button
                        type="submit"
                        className="primary-btn"
                        disabled={!selectedFile || uploading}
                    >
                        {uploading ? "Processing PDF Pipeline..." : "Upload & Index PDF"}
                    </button>
                </form>

                {uploading && (
                    <div className="info-box">
                        Running full RAG pipeline (extracting → cleaning → splitting → embeddings → Qdrant). Large PDFs may take a few minutes.
                    </div>
                )}

                {error && <div className="error-box">{error}</div>}

                {uploadResult && (
                    <div className="success-box">
                        <strong>{uploadResult.message}</strong>
                        <div className="result-stats">
                            <span>New PDFs: {uploadResult.newPDFs}</span>
                            {uploadResult.totalChunks !== undefined && (
                                <span>Chunks: {uploadResult.totalChunks}</span>
                            )}
                            {uploadResult.totalStored !== undefined && (
                                <span>Stored in Qdrant: {uploadResult.totalStored}</span>
                            )}
                        </div>
                    </div>
                )}
            </div>

            <div className="card">
                <div className="card-header-row">
                    <h2>Indexed Knowledge Base PDFs</h2>
                    <button
                        type="button"
                        className="secondary-btn"
                        onClick={fetchPdfs}
                        disabled={loadingList}
                    >
                        {loadingList ? "Refreshing..." : "Refresh"}
                    </button>
                </div>

                {pdfList.length === 0 ? (
                    <p className="muted">No PDFs found in knowledge base.</p>
                ) : (
                    <div className="table-wrap">
                        <table className="pdf-table">
                            <thead>
                                <tr>
                                    <th>Filename</th>
                                    <th>Qdrant Status</th>
                                    <th>Chunks (BM25)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pdfList.map((pdf, idx) => (
                                    <tr key={idx}>
                                        <td>{pdf.filename}</td>
                                        <td>
                                            <span className={`status-pill ${pdf.storedInQdrant ? "ok" : "pending"}`}>
                                                {pdf.storedInQdrant ? "Stored in Qdrant" : "Not Indexed"}
                                            </span>
                                        </td>
                                        <td>{pdf.chunkCount}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
