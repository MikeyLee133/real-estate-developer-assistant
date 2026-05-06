import uuid
from datetime import datetime

import google.generativeai as genai
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.document import Document
from app.models.extraction import Extraction, SourceSnippet
from app.models.task import Task
from app.prompts.extraction import EXTRACTION_TOOL, SYSTEM_PROMPT

genai.configure(api_key=settings.google_api_key)

_TOOL = genai.protos.Tool(
    function_declarations=[
        genai.protos.FunctionDeclaration(
            name=EXTRACTION_TOOL["name"],
            description=EXTRACTION_TOOL["description"],
            parameters=genai.protos.Schema(
                type=genai.protos.Type.OBJECT,
                properties={
                    "permit_number":   genai.protos.Schema(type=genai.protos.Type.STRING),
                    "agency_name":     genai.protos.Schema(type=genai.protos.Type.STRING),
                    "contact_name":    genai.protos.Schema(type=genai.protos.Type.STRING),
                    "deadline":        genai.protos.Schema(type=genai.protos.Type.STRING),
                    "inspection_type": genai.protos.Schema(type=genai.protos.Type.STRING),
                    "required_action": genai.protos.Schema(type=genai.protos.Type.STRING),
                    "doc_status":      genai.protos.Schema(type=genai.protos.Type.STRING),
                    "summary":         genai.protos.Schema(type=genai.protos.Type.STRING),
                    "action_items": genai.protos.Schema(
                        type=genai.protos.Type.ARRAY,
                        items=genai.protos.Schema(
                            type=genai.protos.Type.OBJECT,
                            properties={
                                "title":       genai.protos.Schema(type=genai.protos.Type.STRING),
                                "description": genai.protos.Schema(type=genai.protos.Type.STRING),
                                "due_date":    genai.protos.Schema(type=genai.protos.Type.STRING),
                            },
                        ),
                    ),
                    "source_snippets": genai.protos.Schema(
                        type=genai.protos.Type.ARRAY,
                        items=genai.protos.Schema(
                            type=genai.protos.Type.OBJECT,
                            properties={
                                "field_name":   genai.protos.Schema(type=genai.protos.Type.STRING),
                                "snippet_text": genai.protos.Schema(type=genai.protos.Type.STRING),
                            },
                        ),
                    ),
                },
                required=["summary", "action_items", "source_snippets"],
            ),
        )
    ]
)

_model = genai.GenerativeModel(
    model_name="gemini-1.5-flash",
    system_instruction=SYSTEM_PROMPT,
    tools=[_TOOL],
)


def _locate_snippet(raw_text: str, snippet: str) -> tuple[int, int] | None:
    idx = raw_text.find(snippet)
    if idx == -1:
        idx = raw_text.lower().find(snippet.lower())
    if idx == -1:
        return None
    return idx, idx + len(snippet)


def run_extraction(document: Document, db: Session) -> None:
    try:
        response = _model.generate_content(
            f"Extract all relevant information from this document:\n\n{document.raw_text[:12000]}",
            tool_config={"function_calling_config": {"mode": "ANY"}},
        )

        # Pull the function call out of the response
        fc = None
        for part in response.candidates[0].content.parts:
            if part.function_call:
                fc = part.function_call
                break

        if fc is None:
            raise ValueError("Gemini did not return a function call")

        # Convert MapComposite to plain dict
        data = {k: v for k, v in fc.args.items()}

        extraction_id = str(uuid.uuid4())
        extraction = Extraction(
            id=extraction_id,
            document_id=document.id,
            permit_number=data.get("permit_number"),
            agency_name=data.get("agency_name"),
            contact_name=data.get("contact_name"),
            deadline=data.get("deadline"),
            inspection_type=data.get("inspection_type"),
            required_action=data.get("required_action"),
            doc_status=data.get("doc_status"),
            summary=data.get("summary"),
        )
        db.add(extraction)

        for raw_snippet in data.get("source_snippets", []):
            field = raw_snippet.get("field_name", "")
            text = raw_snippet.get("snippet_text", "")
            if not text:
                continue
            offsets = _locate_snippet(document.raw_text, text)
            db.add(SourceSnippet(
                id=str(uuid.uuid4()),
                extraction_id=extraction_id,
                field_name=field,
                snippet_text=text,
                char_start=offsets[0] if offsets else None,
                char_end=offsets[1] if offsets else None,
            ))

        for i, item in enumerate(data.get("action_items", [])):
            db.add(Task(
                id=str(uuid.uuid4()),
                document_id=document.id,
                title=item.get("title", "Untitled task"),
                description=item.get("description"),
                due_date=item.get("due_date"),
                status="todo",
                sort_order=i,
            ))

        document.status = "done"
        db.commit()

    except Exception as exc:
        db.rollback()
        document.status = "error"
        document.error_msg = str(exc)
        db.commit()
        raise
