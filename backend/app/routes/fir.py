"""
FastAPI Router for FIR Document Ingestion, NLP Extraction, Graph Generation, and SHAP Explainability.
"""
import uuid
import logging
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from pydantic import BaseModel

from app.services.fir_parser import extract_text_from_pdf, normalize_fir_text
from app.services.fir_extractor import extract_fir_intelligence
from app.services.graph_service import (
    build_networkx_graph_from_extracted_data,
    compute_graph_analytics,
    serialize_to_cytoscape_json
)
from app.services.ml_service import analyze_entity_intelligence, map_node_to_xgboost_features
from app.services.explainability_service import explain_prediction_with_shap

logger = logging.getLogger("sentinelx.routes.fir")

router = APIRouter(prefix="/api/fir", tags=["FIR Intelligence"])

# In-memory document & graph cache
_DOCUMENTS_CACHE: Dict[str, Dict[str, Any]] = {}


def get_cached_fir_documents() -> Dict[str, Dict[str, Any]]:
    """Helper to access cached FIR documents across routes."""
    return _DOCUMENTS_CACHE


class FirTextUploadRequest(BaseModel):
    title: Optional[str] = "FIR Record"
    text: str


@router.post("/upload")
async def upload_fir_pdf(
    file: Optional[UploadFile] = File(None),
    raw_text: Optional[str] = Form(None),
    document_title: Optional[str] = Form("FIR Document")
):
    """
    Complete FIR Ingestion Pipeline:
    Upload PDF/Text -> Text Extraction -> spaCy/NER & Relationship Extraction -> NetworkX Graph -> Cytoscape JSON.
    """
    doc_id = f"FIR-{uuid.uuid4().hex[:8].upper()}"
    filename = file.filename if file else f"{document_title}.txt"

    logger.info(f"[FIR] Upload received: filename={filename}")

    # 1. Text Extraction
    if file:
        if not file.filename.lower().endswith((".pdf", ".txt")):
            raise HTTPException(status_code=400, detail="Only PDF and TXT documents are supported.")
        try:
            content = await file.read()
            if file.filename.lower().endswith(".pdf"):
                extraction_res = extract_text_from_pdf(content, filename=file.filename)
                if extraction_res["extraction_status"] == "scanned_ocr_required":
                    logger.warning(f"[FIR] Scanned PDF requiring OCR: {filename}")
                    return {
                        "document_id": doc_id,
                        "document_name": filename,
                        "status": "scanned_ocr_required",
                        "message": extraction_res["error_message"],
                        "page_count": extraction_res["page_count"]
                    }
                elif extraction_res["extraction_status"] == "error":
                    raise HTTPException(status_code=422, detail=extraction_res["error_message"])
                fir_text = extraction_res["text"]
            else:
                fir_text = normalize_fir_text(content.decode("utf-8", errors="ignore"))
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"[FIR] File reading error: {e}")
            raise HTTPException(status_code=500, detail=f"Failed to read document: {str(e)}")
    elif raw_text:
        fir_text = normalize_fir_text(raw_text)
    else:
        raise HTTPException(status_code=400, detail="Please provide a PDF file or text content.")

    if not fir_text or len(fir_text.strip()) < 10:
        raise HTTPException(status_code=422, detail="Document text is empty or unreadable.")

    logger.info(f"[FIR] Document ID: {doc_id}")

    # 2. Entity & Contextual Relationship Extraction
    try:
        extraction_data = extract_fir_intelligence(fir_text)
        entities = extraction_data["entities"]
        relationships = extraction_data["relationships"]
        logger.info(f"[FIR] Extracted entities: {len(entities)}")
        logger.info(f"[FIR] Extracted relationships: {len(relationships)}")
    except Exception as e:
        logger.error(f"[FIR] NLP extraction error: {e}")
        raise HTTPException(status_code=500, detail=f"Entity extraction failed: {str(e)}")

    # 3. NetworkX Graph Building & Analytics
    try:
        logger.info(f"[FIR] Building FIR graph...")
        G = build_networkx_graph_from_extracted_data(entities, relationships)
        analytics = compute_graph_analytics(G)
        cyto_json = serialize_to_cytoscape_json(G, analytics)
        logger.info(f"[FIR] Graph nodes: {len(cyto_json['nodes'])}, Graph edges: {len(cyto_json['edges'])}")
    except Exception as e:
        logger.error(f"[FIR] Graph generation error: {e}")
        raise HTTPException(status_code=500, detail=f"Graph generation failed: {str(e)}")

    # 4. Attach XGBoost Analytical Risk Estimates & SHAP to Person Nodes
    person_nodes = [n for n in cyto_json["nodes"] if n["type"] == "person"]
    for p_node in person_nodes:
        try:
            analysis = analyze_entity_intelligence(p_node, analytics)
            p_node["risk_score"] = analysis["analytical_risk_estimate"]
            p_node["risk_tier"] = analysis["risk_tier"]
            p_node["color_code"] = analysis["color_code"]
            p_node["key_risk_drivers"] = analysis["key_risk_drivers"]
            p_node["shap_explanation"] = analysis["shap_explanation"]
        except Exception as e:
            logger.warning(f"[FIR] Could not compute ML analysis for node {p_node.get('id')}: {e}")
            p_node["risk_score"] = 50.0
            p_node["risk_tier"] = "MODERATE"

    # Cache graph results for document
    result_payload = {
        "document_id": doc_id,
        "document_name": filename,
        "status": "success",
        "raw_text_snippet": fir_text[:500] + ("..." if len(fir_text) > 500 else ""),
        "entities_count": len(entities),
        "relationships_count": len(relationships),
        "graph": cyto_json
    }

    _DOCUMENTS_CACHE[doc_id] = result_payload
    logger.info(f"[FIR] Returning FIR graph: {doc_id}")
    return result_payload


@router.get("/documents")
def list_fir_documents():
    """List all uploaded and processed FIR documents."""
    return [
        {
            "document_id": doc_id,
            "document_name": doc["document_name"],
            "entities_count": doc.get("entities_count", 0),
            "relationships_count": doc.get("relationships_count", 0),
            "status": doc.get("status", "success")
        }
        for doc_id, doc in _DOCUMENTS_CACHE.items()
    ]


from app.database.connection import SessionLocal
from app.services.historical_link_service import build_connected_intelligence_graph


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/{document_id}/graph")
def get_fir_graph(document_id: str):
    """Retrieve the generated Cytoscape graph for a processed FIR document (FIR MODE)."""
    if document_id not in _DOCUMENTS_CACHE:
        raise HTTPException(status_code=404, detail="FIR document graph not found.")
    return _DOCUMENTS_CACHE[document_id]


@router.get("/{document_id}/connected-graph")
def get_connected_fir_graph(
    document_id: str,
    depth: int = 1
):
    """
    CONNECTED INTELLIGENCE MODE:
    Merges the current FIR graph with verified historical entities and case links from the SQLite database.
    """
    if document_id not in _DOCUMENTS_CACHE:
        raise HTTPException(status_code=404, detail=f"FIR document graph not found for document_id={document_id}")

    fir_payload = _DOCUMENTS_CACHE[document_id]
    db = SessionLocal()
    try:
        connected_payload = build_connected_intelligence_graph(
            doc_id=document_id,
            fir_payload=fir_payload,
            db=db,
            depth=max(1, min(depth, 3))
        )
        return connected_payload
    except Exception as e:
        logger.error(f"[FIR] Error building connected intelligence graph: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to generate connected graph: {str(e)}")
    finally:
        db.close()


@router.post("/explain-entity")
def explain_entity(node_data: Dict[str, Any]):
    """Returns exact TreeSHAP attribution and feature breakdown for any graph node."""
    try:
        features = map_node_to_xgboost_features(node_data)
        shap_res = explain_prediction_with_shap(features, top_k=8)
        return {
            "entity_id": node_data.get("id"),
            "features_used": features,
            "shap_explanation": shap_res
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Explainability error: {str(e)}")


