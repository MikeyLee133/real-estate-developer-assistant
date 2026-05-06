import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { deleteDocument, getDocuments } from "../api/client";
import { UploadModal } from "../components/UploadModal";
import type { Document } from "../types";

const STATUS_BADGE: Record<string, string> = {
  processing: "badge-processing",
  done: "badge-done",
  error: "badge-error",
};

export function Dashboard() {
  const [docs, setDocs] = useState<Document[]>([]);
  const [showUpload, setShowUpload] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    getDocuments()
      .then(setDocs)
      .finally(() => setLoading(false));
  }, []);

  // Poll processing documents until they finish
  useEffect(() => {
    const processingIds = docs.filter((d) => d.status === "processing").map((d) => d.id);
    if (processingIds.length === 0) return;
    const timer = setInterval(async () => {
      const updated = await getDocuments();
      setDocs(updated);
      if (updated.every((d) => d.status !== "processing")) clearInterval(timer);
    }, 2000);
    return () => clearInterval(timer);
  }, [docs]);

  async function handleDelete(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm("Delete this document and all its data?")) return;
    await deleteDocument(id);
    setDocs((prev) => prev.filter((d) => d.id !== id));
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Permit Assistant</h1>
          <p className="subtitle">AI-powered construction document extraction</p>
        </div>
        <button className="btn-primary" onClick={() => setShowUpload(true)}>
          + Add Document
        </button>
      </div>

      {loading && <div className="loading-msg">Loading documents...</div>}

      {!loading && docs.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h3>No documents yet</h3>
          <p>Upload a permit PDF or paste an email to get started.</p>
          <button className="btn-primary" onClick={() => setShowUpload(true)}>
            Add your first document
          </button>
        </div>
      )}

      <div className="doc-list">
        {docs.map((doc) => (
          <div
            key={doc.id}
            className="doc-row"
            onClick={() => doc.status === "done" && navigate(`/documents/${doc.id}`)}
            style={{ cursor: doc.status === "done" ? "pointer" : "default" }}
          >
            <div className="doc-icon">{doc.source_type === "pdf" ? "📄" : "✉️"}</div>
            <div className="doc-info">
              <span className="doc-name">{doc.filename}</span>
              <span className="doc-date">
                {new Date(doc.created_at).toLocaleDateString()} ·{" "}
                {doc.task_count} action {doc.task_count === 1 ? "item" : "items"}
              </span>
              {doc.error_msg && <span className="doc-error">{doc.error_msg}</span>}
            </div>
            <span className={`badge ${STATUS_BADGE[doc.status]}`}>
              {doc.status === "processing" ? "⏳ Processing..." : doc.status}
            </span>
            <button
              className="btn-ghost small danger"
              onClick={(e) => handleDelete(doc.id, e)}
            >
              Delete
            </button>
          </div>
        ))}
      </div>

      {showUpload && (
        <UploadModal
          onClose={() => setShowUpload(false)}
          onSuccess={(doc) => {
            setDocs((prev) => [doc, ...prev]);
            setShowUpload(false);
          }}
        />
      )}
    </div>
  );
}
