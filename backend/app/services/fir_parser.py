"""
FIR Document Parser Service
Extracts and normalizes text from uploaded PDF FIR documents using PyMuPDF and pypdf.
Detects empty or scanned image-only PDFs requiring OCR rather than failing silently.
"""
import io
import re
import logging
from typing import BinaryIO, Dict, Any, Optional
import pymupdf  # PyMuPDF
import pypdf

logger = logging.getLogger("sentinelx.fir.parser")


def extract_text_from_pdf(
    file_bytes: bytes,
    filename: str = "document.pdf"
) -> Dict[str, Any]:
    """
    Extracts text from PDF bytes using PyMuPDF with pypdf fallback.
    Normalizes whitespace and detects scanned documents.
    """
    if not file_bytes:
        return {
            "document_name": filename,
            "text": "",
            "page_count": 0,
            "character_count": 0,
            "extraction_status": "error",
            "error_message": "Uploaded file is empty (0 bytes)."
        }

    text_pages = []
    page_count = 0
    extraction_method = "pymupdf"

    try:
        # 1. Primary extractor: PyMuPDF
        doc = pymupdf.open(stream=file_bytes, filetype="pdf")
        page_count = len(doc)

        for page_idx in range(page_count):
            page = doc.load_page(page_idx)
            page_text = page.get_text("text") or ""
            text_pages.append(page_text)

        doc.close()
    except Exception as e_fitz:
        logger.warning(f"PyMuPDF extraction failed for {filename}: {e_fitz}. Falling back to pypdf.")
        extraction_method = "pypdf"
        text_pages = []
        try:
            reader = pypdf.PdfReader(io.BytesIO(file_bytes))
            page_count = len(reader.pages)
            for page in reader.pages:
                page_text = page.extract_text() or ""
                text_pages.append(page_text)
        except Exception as e_pypdf:
            logger.error(f"pypdf extraction also failed for {filename}: {e_pypdf}")
            return {
                "document_name": filename,
                "text": "",
                "page_count": page_count,
                "character_count": 0,
                "extraction_status": "error",
                "error_message": f"Malformed or unreadable PDF: {str(e_pypdf)}"
            }

    raw_text = "\n\n".join(text_pages)
    normalized_text = normalize_fir_text(raw_text)
    char_count = len(normalized_text)

    # 2. Scanned PDF / OCR Detection
    # If a multi-page PDF produces fewer than 40 readable characters, it is almost certainly a scanned image
    if page_count > 0 and char_count < (30 * max(1, page_count)):
        return {
            "document_name": filename,
            "text": normalized_text,
            "page_count": page_count,
            "character_count": char_count,
            "extraction_status": "scanned_ocr_required",
            "extraction_method": extraction_method,
            "error_message": "Scanned or image-only PDF detected. Text extraction requires Optical Character Recognition (OCR)."
        }

    return {
        "document_name": filename,
        "text": normalized_text,
        "page_count": page_count,
        "character_count": char_count,
        "extraction_status": "success",
        "extraction_method": extraction_method,
        "error_message": None
    }


def normalize_fir_text(text: str) -> str:
    """Normalizes whitespace, line breaks, and formatting in legal/police FIR text."""
    if not text:
        return ""

    # Replace carriage returns
    text = text.replace("\r\n", "\n").replace("\r", "\n")

    # Replace non-breaking spaces and special quotes
    text = text.replace("\xa0", " ").replace("“", '"').replace("”", '"').replace("’", "'").replace("‘", "'")

    # Clean multiple spaces on individual lines
    lines = []
    for line in text.split("\n"):
        line = re.sub(r"[ \t]+", " ", line).strip()
        lines.append(line)

    # Collapse 3+ newlines to 2 newlines (paragraph boundary)
    normalized = "\n".join(lines)
    normalized = re.sub(r"\n{3,}", "\n\n", normalized)

    return normalized.strip()
