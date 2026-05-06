import type {
  Document,
  DocumentDetailResponse,
  Extraction,
  Task,
} from "../types";

const BASE = "http://localhost:8000/api";

async function req<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail ?? `Request failed: ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// Documents
export const getDocuments = (): Promise<Document[]> => req("/documents");

export const getDocument = (id: string): Promise<DocumentDetailResponse> =>
  req(`/documents/${id}`);

export const uploadPdf = (file: File): Promise<Document> => {
  const form = new FormData();
  form.append("file", file);
  return req("/documents/upload", { method: "POST", body: form });
};

export const uploadText = (
  content: string,
  filename = "pasted-email.txt"
): Promise<Document> =>
  req("/documents/text", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, filename }),
  });

export const retryExtraction = (id: string): Promise<Document> =>
  req(`/documents/${id}/retry`, { method: "POST" });

export const deleteDocument = (id: string): Promise<void> =>
  req(`/documents/${id}`, { method: "DELETE" });

// Extractions
export const updateExtraction = (
  id: string,
  data: Partial<Extraction>
): Promise<Extraction> =>
  req(`/extractions/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

// Tasks
export const getTasks = (status?: string): Promise<Task[]> =>
  req(`/tasks${status ? `?status=${status}` : ""}`);

export const updateTask = (id: string, data: Partial<Task>): Promise<Task> =>
  req(`/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

export const deleteTask = (id: string): Promise<void> =>
  req(`/tasks/${id}`, { method: "DELETE" });
