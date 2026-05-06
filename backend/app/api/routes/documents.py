import os
import shutil
import uuid
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.models.document import Document
from app.models.extraction import Extraction, SourceSnippet
from app.models.task import Task
from app.schemas.document import DocumentDetailOut, DocumentOut
from app.schemas.extraction import ExtractionOut, SourceSnippetOut
from app.services.extractor import run_extraction
from app.services.pdf_parser import extract_text_from_pdf

router = APIRouter(prefix="/documents", tags=["documents"])


class TextInput(BaseModel):
    content: str
    filename: str = "pasted-email.txt"


def _build_document_out(doc: Document, db: Session) -> DocumentOut:
    task_count = db.query(func.count(Task.id)).filter(Task.document_id == doc.id).scalar()
    return DocumentOut(
        id=doc.id,
        filename=doc.filename,
        source_type=doc.source_type,
        status=doc.status,
        error_msg=doc.error_msg,
        created_at=doc.created_at,
        task_count=task_count,
    )


@router.get("", response_model=list[DocumentOut])
def list_documents(db: Session = Depends(get_db)):
    docs = db.query(Document).order_by(Document.created_at.desc()).all()
    return [_build_document_out(d, db) for d in docs]


@router.get("/{doc_id}", response_model=dict)
def get_document(doc_id: str, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    extraction = db.query(Extraction).filter(Extraction.document_id == doc_id).first()
    snippets = []
    if extraction:
        snippets = db.query(SourceSnippet).filter(
            SourceSnippet.extraction_id == extraction.id
        ).all()

    tasks = db.query(Task).filter(Task.document_id == doc_id).order_by(Task.sort_order).all()

    extraction_out = None
    if extraction:
        from app.schemas.extraction import ExtractionOut, SourceSnippetOut
        from app.schemas.task import TaskOut
        extraction_out = ExtractionOut(
            id=extraction.id,
            document_id=extraction.document_id,
            permit_number=extraction.permit_number,
            agency_name=extraction.agency_name,
            contact_name=extraction.contact_name,
            deadline=extraction.deadline,
            inspection_type=extraction.inspection_type,
            required_action=extraction.required_action,
            doc_status=extraction.doc_status,
            summary=extraction.summary,
            snippets=[SourceSnippetOut.from_orm(s) for s in snippets],
            created_at=extraction.created_at,
            updated_at=extraction.updated_at,
        ).model_dump()

    from app.schemas.task import TaskOut
    return {
        "document": DocumentDetailOut(
            id=doc.id,
            filename=doc.filename,
            source_type=doc.source_type,
            raw_text=doc.raw_text,
            status=doc.status,
            error_msg=doc.error_msg,
            created_at=doc.created_at,
            task_count=len(tasks),
        ).model_dump(),
        "extraction": extraction_out,
        "tasks": [TaskOut.from_orm(t).model_dump() for t in tasks],
    }


@router.post("/upload", response_model=DocumentOut, status_code=201)
async def upload_pdf(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(exist_ok=True)
    file_id = str(uuid.uuid4())
    file_path = upload_dir / f"{file_id}.pdf"

    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    file_size_mb = os.path.getsize(file_path) / (1024 * 1024)
    if file_size_mb > settings.max_upload_mb:
        os.remove(file_path)
        raise HTTPException(status_code=413, detail=f"File exceeds {settings.max_upload_mb}MB limit")

    raw_text = extract_text_from_pdf(str(file_path))
    if not raw_text.strip():
        os.remove(file_path)
        raise HTTPException(status_code=422, detail="Could not extract text from PDF. It may be a scanned image.")

    doc = Document(
        id=file_id,
        filename=file.filename,
        source_type="pdf",
        raw_text=raw_text,
        file_path=str(file_path),
        status="processing",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    background_tasks.add_task(run_extraction, doc, db)
    return _build_document_out(doc, db)


@router.post("/text", response_model=DocumentOut, status_code=201)
def upload_text(
    body: TextInput,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    if not body.content.strip():
        raise HTTPException(status_code=400, detail="Content cannot be empty")

    doc = Document(
        id=str(uuid.uuid4()),
        filename=body.filename,
        source_type="email",
        raw_text=body.content,
        file_path=None,
        status="processing",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    background_tasks.add_task(run_extraction, doc, db)
    return _build_document_out(doc, db)


@router.post("/{doc_id}/retry", response_model=DocumentOut)
def retry_extraction(
    doc_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if doc.status == "processing":
        raise HTTPException(status_code=409, detail="Document is already processing")

    # Clear previous extraction data
    extraction = db.query(Extraction).filter(Extraction.document_id == doc_id).first()
    if extraction:
        db.query(SourceSnippet).filter(SourceSnippet.extraction_id == extraction.id).delete()
        db.delete(extraction)
    db.query(Task).filter(Task.document_id == doc_id).delete()

    doc.status = "processing"
    doc.error_msg = None
    db.commit()
    db.refresh(doc)

    background_tasks.add_task(run_extraction, doc, db)
    return _build_document_out(doc, db)


@router.delete("/{doc_id}", status_code=204)
def delete_document(doc_id: str, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if doc.file_path and os.path.exists(doc.file_path):
        os.remove(doc.file_path)
    db.delete(doc)
    db.commit()
