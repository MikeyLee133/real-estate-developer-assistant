from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.extraction import Extraction, SourceSnippet
from app.schemas.extraction import ExtractionOut, ExtractionPatch, SourceSnippetOut

router = APIRouter(prefix="/extractions", tags=["extractions"])


@router.get("/{extraction_id}", response_model=ExtractionOut)
def get_extraction(extraction_id: str, db: Session = Depends(get_db)):
    extraction = db.query(Extraction).filter(Extraction.id == extraction_id).first()
    if not extraction:
        raise HTTPException(status_code=404, detail="Extraction not found")
    snippets = db.query(SourceSnippet).filter(SourceSnippet.extraction_id == extraction_id).all()
    return ExtractionOut(
        **{c.name: getattr(extraction, c.name) for c in Extraction.__table__.columns},
        snippets=[SourceSnippetOut.from_orm(s) for s in snippets],
    )


@router.patch("/{extraction_id}", response_model=ExtractionOut)
def update_extraction(
    extraction_id: str,
    body: ExtractionPatch,
    db: Session = Depends(get_db),
):
    extraction = db.query(Extraction).filter(Extraction.id == extraction_id).first()
    if not extraction:
        raise HTTPException(status_code=404, detail="Extraction not found")

    for field, value in body.model_dump(exclude_none=True).items():
        setattr(extraction, field, value)
    extraction.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(extraction)

    snippets = db.query(SourceSnippet).filter(SourceSnippet.extraction_id == extraction_id).all()
    return ExtractionOut(
        **{c.name: getattr(extraction, c.name) for c in Extraction.__table__.columns},
        snippets=[SourceSnippetOut.from_orm(s) for s in snippets],
    )
