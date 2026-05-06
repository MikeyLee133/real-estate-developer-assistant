SYSTEM_PROMPT = """You are an expert assistant that reads construction permits, city agency emails,
and project management documents. You extract structured information accurately and concisely.
Only extract information that is explicitly stated in the document — do not infer or fabricate values.
If a field is not present, omit it or return null."""

EXTRACTION_TOOL = {
    "name": "extract_permit_fields",
    "description": (
        "Extract structured fields from a construction permit or related document. "
        "Return only what is explicitly present in the text."
    ),
    "input_schema": {
        "type": "object",
        "properties": {
            "permit_number": {
                "type": "string",
                "description": "The permit number or application number, e.g. 'BP-2024-00123'",
            },
            "agency_name": {
                "type": "string",
                "description": "The name of the city agency, department, or authority issuing or managing the permit",
            },
            "contact_name": {
                "type": "string",
                "description": "The name of the specific person to contact (inspector, plan checker, etc.)",
            },
            "deadline": {
                "type": "string",
                "description": "Any deadline, expiration date, or response-by date mentioned",
            },
            "inspection_type": {
                "type": "string",
                "description": "The type of inspection required or scheduled, e.g. 'Framing Inspection', 'Final Electrical'",
            },
            "required_action": {
                "type": "string",
                "description": "The primary action the recipient must take, e.g. 'Submit revised plans', 'Schedule inspection'",
            },
            "doc_status": {
                "type": "string",
                "description": "The current status of the permit or request as stated in the document, e.g. 'Approved', 'Pending Corrections', 'Expired'",
            },
            "summary": {
                "type": "string",
                "description": "A 2-3 sentence plain-English summary of the document written for a non-expert homeowner or developer",
            },
            "action_items": {
                "type": "array",
                "description": "Concrete to-do items the recipient needs to act on",
                "items": {
                    "type": "object",
                    "properties": {
                        "title": {"type": "string"},
                        "description": {"type": "string"},
                        "due_date": {"type": "string"},
                    },
                    "required": ["title"],
                },
            },
            "source_snippets": {
                "type": "array",
                "description": "For each extracted field, provide the exact verbatim text from the document that supports it",
                "items": {
                    "type": "object",
                    "properties": {
                        "field_name": {
                            "type": "string",
                            "description": "One of: permit_number, agency_name, contact_name, deadline, inspection_type, required_action, doc_status",
                        },
                        "snippet_text": {
                            "type": "string",
                            "description": "The verbatim sentence or phrase from the source document",
                        },
                    },
                    "required": ["field_name", "snippet_text"],
                },
            },
        },
        "required": ["summary", "action_items", "source_snippets"],
    },
}
