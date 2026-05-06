from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class SourceSnippetOut(BaseModel):
    id: str
    field_name: str
    snippet_text: str
    char_start: Optional[int]
    char_end: Optional[int]

    class Config:
        from_attributes = True


class ExtractionOut(BaseModel):
    id: str
    document_id: str
    permit_number: Optional[str]
    agency_name: Optional[str]
    contact_name: Optional[str]
    deadline: Optional[str]
    inspection_type: Optional[str]
    required_action: Optional[str]
    doc_status: Optional[str]
    summary: Optional[str]
    snippets: list[SourceSnippetOut] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ExtractionPatch(BaseModel):
    permit_number: Optional[str] = None
    agency_name: Optional[str] = None
    contact_name: Optional[str] = None
    deadline: Optional[str] = None
    inspection_type: Optional[str] = None
    required_action: Optional[str] = None
    doc_status: Optional[str] = None
    summary: Optional[str] = None
