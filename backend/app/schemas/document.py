from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class DocumentOut(BaseModel):
    id: str
    filename: str
    source_type: str
    status: str
    error_msg: Optional[str]
    created_at: datetime
    task_count: int = 0

    class Config:
        from_attributes = True


class DocumentDetailOut(DocumentOut):
    raw_text: str
