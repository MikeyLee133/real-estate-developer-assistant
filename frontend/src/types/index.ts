export interface Document {
  id: string;
  filename: string;
  source_type: "pdf" | "email";
  status: "processing" | "done" | "error";
  error_msg: string | null;
  created_at: string;
  task_count: number;
}

export interface DocumentDetail extends Document {
  raw_text: string;
}

export interface SourceSnippet {
  id: string;
  field_name: string;
  snippet_text: string;
  char_start: number | null;
  char_end: number | null;
}

export interface Extraction {
  id: string;
  document_id: string;
  permit_number: string | null;
  agency_name: string | null;
  contact_name: string | null;
  deadline: string | null;
  inspection_type: string | null;
  required_action: string | null;
  doc_status: string | null;
  summary: string | null;
  snippets: SourceSnippet[];
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  document_id: string;
  title: string;
  description: string | null;
  status: "todo" | "waiting" | "done";
  due_date: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface DocumentDetailResponse {
  document: DocumentDetail;
  extraction: Extraction | null;
  tasks: Task[];
}
