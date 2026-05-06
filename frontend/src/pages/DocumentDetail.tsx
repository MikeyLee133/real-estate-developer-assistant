import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getDocument, retryExtraction } from "../api/client";
import { ExtractionPanel } from "../components/ExtractionPanel";
import { TaskBoard } from "../components/TaskBoard";
import type { DocumentDetailResponse, Extraction, SourceSnippet, Task } from "../types";

export function DocumentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<DocumentDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSnippet, setActiveSnippet] = useState<SourceSnippet | null>(null);
  const rawTextRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    getDocument(id)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  function handleSnippetClick(snippet: SourceSnippet) {
    setActiveSnippet(snippet);
    // Scroll raw text panel to snippet
    if (rawTextRef.current && snippet.char_start !== null) {
      const text = data?.document.raw_text ?? "";
      const pre = rawTextRef.current.querySelector("pre");
      if (!pre) return;
      // Rough scroll: char offset / avg chars per px
      const lineHeight = 20;
      const charsPerLine = 80;
      const lineNum = Math.floor(snippet.char_start / charsPerLine);
      rawTextRef.current.scrollTop = lineNum * lineHeight;
    }
  }

  async function handleRetry() {
    if (!id) return;
    await retryExtraction(id);
    setLoading(true);
    setError(null);
    const updated = await getDocument(id);
    setData(updated);
    setLoading(false);
  }

  function highlightText(text: string): string {
    if (!activeSnippet?.snippet_text) return escapeHtml(text);
    const escaped = escapeHtml(text);
    const snippet = escapeHtml(activeSnippet.snippet_text);
    return escaped.replace(
      snippet,
      `<mark class="highlight">${snippet}</mark>`
    );
  }

  if (loading) return <div className="page"><div className="loading-msg">Loading document...</div></div>;
  if (error) return <div className="page"><div className="error-msg">{error}</div></div>;
  if (!data) return null;

  const { document: doc, extraction, tasks } = data;

  return (
    <div className="page detail-page">
      <div className="detail-header">
        <button className="btn-ghost" onClick={() => navigate(-1)}>← Back</button>
        <div>
          <h1>{doc.filename}</h1>
          <span className={`badge badge-${doc.status}`}>{doc.status}</span>
        </div>
        {doc.status === "error" && (
          <button className="btn-primary" onClick={handleRetry}>Retry Extraction</button>
        )}
      </div>

      <div className="detail-body">
        {/* Left: raw document text */}
        <div className="raw-text-panel" ref={rawTextRef}>
          <div className="panel-label">Source Document</div>
          {activeSnippet && (
            <div className="snippet-banner">
              Showing source for: <strong>{activeSnippet.field_name.replace("_", " ")}</strong>
              <button className="btn-ghost small" onClick={() => setActiveSnippet(null)}>✕</button>
            </div>
          )}
          <pre
            dangerouslySetInnerHTML={{ __html: highlightText(doc.raw_text) }}
          />
        </div>

        {/* Right: extraction + tasks */}
        <div className="right-panel">
          {doc.status === "processing" && (
            <div className="processing-msg">
              <div className="spinner" /> Extracting information with AI...
            </div>
          )}

          {doc.status === "error" && (
            <div className="error-msg">
              Extraction failed: {doc.error_msg}
            </div>
          )}

          {extraction && (
            <ExtractionPanel
              extraction={extraction}
              onSnippetClick={handleSnippetClick}
              onChange={(updated: Extraction) =>
                setData((prev) => prev ? { ...prev, extraction: updated } : prev)
              }
            />
          )}

          {tasks.length > 0 && (
            <div className="tasks-section">
              <h3>Action Items</h3>
              <TaskBoard
                tasks={tasks}
                onChange={(updated: Task[]) =>
                  setData((prev) => prev ? { ...prev, tasks: updated } : prev)
                }
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
