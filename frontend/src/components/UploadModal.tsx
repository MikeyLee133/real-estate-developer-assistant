import { useRef, useState } from "react";
import { uploadPdf, uploadText } from "../api/client";
import type { Document } from "../types";

interface Props {
  onClose: () => void;
  onSuccess: (doc: Document) => void;
}

export function UploadModal({ onClose, onSuccess }: Props) {
  const [tab, setTab] = useState<"pdf" | "text">("pdf");
  const [dragging, setDragging] = useState(false);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setLoading(true);
    setError(null);
    try {
      const doc = await uploadPdf(file);
      onSuccess(doc);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleTextSubmit() {
    if (!text.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const doc = await uploadText(text);
      onSuccess(doc);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add Document</h2>
          <button className="btn-ghost" onClick={onClose}>✕</button>
        </div>

        <div className="tab-bar">
          <button
            className={`tab ${tab === "pdf" ? "active" : ""}`}
            onClick={() => setTab("pdf")}
          >
            Upload PDF
          </button>
          <button
            className={`tab ${tab === "text" ? "active" : ""}`}
            onClick={() => setTab("text")}
          >
            Paste Email
          </button>
        </div>

        {tab === "pdf" && (
          <div
            className={`dropzone ${dragging ? "dragging" : ""}`}
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files[0];
              if (file) handleFile(file);
            }}
          >
            <input
              type="file"
              accept=".pdf"
              ref={fileRef}
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />
            <div className="dropzone-icon">📄</div>
            <p>Drag & drop a PDF here, or click to browse</p>
            <span className="hint">Max 20MB</span>
          </div>
        )}

        {tab === "text" && (
          <div className="text-input-area">
            <textarea
              placeholder="Paste permit email or document text here..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={10}
            />
            <button
              className="btn-primary"
              onClick={handleTextSubmit}
              disabled={!text.trim() || loading}
            >
              Extract Information
            </button>
          </div>
        )}

        {loading && (
          <div className="loading-bar">
            <div className="spinner" /> Uploading and processing...
          </div>
        )}
        {error && <div className="error-msg">{error}</div>}
      </div>
    </div>
  );
}
