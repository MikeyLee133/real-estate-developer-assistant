import { useState } from "react";
import { updateExtraction } from "../api/client";
import type { Extraction, SourceSnippet } from "../types";

interface Props {
  extraction: Extraction;
  onSnippetClick: (snippet: SourceSnippet) => void;
  onChange: (updated: Extraction) => void;
}

const FIELDS: { key: keyof Extraction; label: string }[] = [
  { key: "permit_number", label: "Permit Number" },
  { key: "agency_name", label: "Agency" },
  { key: "contact_name", label: "Contact" },
  { key: "deadline", label: "Deadline" },
  { key: "inspection_type", label: "Inspection Type" },
  { key: "required_action", label: "Required Action" },
  { key: "doc_status", label: "Status" },
];

export function ExtractionPanel({ extraction, onSnippetClick, onChange }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const snippetFor = (fieldKey: string): SourceSnippet | undefined =>
    extraction.snippets.find((s) => s.field_name === fieldKey);

  async function saveField(key: string) {
    setSaving(true);
    try {
      const updated = await updateExtraction(extraction.id, { [key]: draft || null });
      onChange(updated);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="extraction-panel">
      <h3>Extracted Information</h3>

      {extraction.summary && (
        <div className="summary-block">
          <label>Summary</label>
          <p>{extraction.summary}</p>
        </div>
      )}

      <div className="fields-grid">
        {FIELDS.map(({ key, label }) => {
          const value = extraction[key] as string | null;
          const snippet = snippetFor(key as string);
          const isEditing = editing === key;

          return (
            <div key={key} className="field-card">
              <div className="field-header">
                <label>{label}</label>
                <div className="field-actions">
                  {snippet && (
                    <button
                      className="btn-source"
                      title="Show source"
                      onClick={() => onSnippetClick(snippet)}
                    >
                      source
                    </button>
                  )}
                  <button
                    className="btn-ghost small"
                    onClick={() => {
                      setEditing(key as string);
                      setDraft(value ?? "");
                    }}
                  >
                    edit
                  </button>
                </div>
              </div>

              {isEditing ? (
                <div className="field-edit">
                  <input
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveField(key as string);
                      if (e.key === "Escape") setEditing(null);
                    }}
                  />
                  <div className="field-edit-btns">
                    <button
                      className="btn-primary small"
                      onClick={() => saveField(key as string)}
                      disabled={saving}
                    >
                      Save
                    </button>
                    <button className="btn-ghost small" onClick={() => setEditing(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <span className={`field-value ${!value ? "empty" : ""}`}>
                  {value ?? "—"}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
