import uuid
from datetime import datetime

from sqlalchemy import Column, DateTime, String, Text

from app.core.database import Base


class Document(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    filename = Column(String, nullable=False)
    source_type = Column(String, nullable=False)  # 'pdf' | 'email'
    raw_text = Column(Text, nullable=False)
    file_path = Column(String, nullable=True)
    status = Column(String, nullable=False, default="processing")  # processing | done | error
    error_msg = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
