import uuid
from datetime import datetime

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text

from app.core.database import Base


class Extraction(Base):
    __tablename__ = "extractions"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    document_id = Column(String, ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    permit_number = Column(String, nullable=True)
    agency_name = Column(String, nullable=True)
    contact_name = Column(String, nullable=True)
    deadline = Column(String, nullable=True)
    inspection_type = Column(String, nullable=True)
    required_action = Column(Text, nullable=True)
    doc_status = Column(String, nullable=True)
    summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class SourceSnippet(Base):
    __tablename__ = "source_snippets"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    extraction_id = Column(String, ForeignKey("extractions.id", ondelete="CASCADE"), nullable=False)
    field_name = Column(String, nullable=False)
    snippet_text = Column(Text, nullable=False)
    char_start = Column(Integer, nullable=True)
    char_end = Column(Integer, nullable=True)
