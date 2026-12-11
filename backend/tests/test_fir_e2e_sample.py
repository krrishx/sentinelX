"""
End-to-End Automated Test for Sample_FIR_SentinelX Pipeline & API Endpoints
Verifies that:
1. FIR upload endpoint exists (POST /api/fir/upload)
2. PDF text extraction works on real Sample_FIR_SentinelX.pdf
3. Entities are extracted properly
4. Relationships are extracted with evidence
5. FIR-specific NetworkX graph is generated
6. Graph endpoint returns the uploaded document's graph (GET /api/fir/{doc_id}/graph and GET /api/graph?document_id={doc_id})
7. Returned graph contains Rohan Malhotra
8. Returned graph contains Vikram Singh
9. Returned graph contains Anand Verma
10. Returned graph contains Sameer Khan
11. Returned graph contains FIR-2026-0471
12. Seeded entities (Devraj Ghost, Karan Blade, etc.) are NOT in this FIR graph
13. Global database graph still returns seeded data when no document_id is specified
14. Node lookup returns FIR entity intelligence profile
"""
import sys
import os
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))


from fastapi.testclient import TestClient
from app.main import app
from app.services.fir_parser import extract_text_from_pdf
from app.services.fir_extractor import extract_fir_intelligence
from app.services.graph_service import (
    build_networkx_graph_from_extracted_data,
    compute_graph_analytics,
    serialize_to_cytoscape_json
)

client = TestClient(app)

SAMPLE_FIR_TEXT = """
FIRST INFORMATION REPORT (Under Section 154 Cr.P.C.)
PS: Special Crime Branch, Regional Command
Case Registration: FIR-2026-0471, Dated: 14-06-2026
Under Section: 420, 120B IPC and Sec 3 PMLA

Brief Statement of Facts:
During intelligence surveillance, suspect Rohan Malhotra coordinates deliveries with Vikram Singh.
Rohan Malhotra was in communication with Vikram Singh using mobile number 9876543210.
Vikram Singh met Anand Verma near a warehouse at Harbor Road, Riverview.
Anand Verma operates the white Mahindra Bolero RJ14AB1234.
Sameer Khan was identified as an associate of Vikram Singh.
Sameer Khan introduced Vikram Singh to Rohan Malhotra.
Vikram Singh has an organizational role in North Star Group.
Rohan Malhotra attended meetings associated with North Star Group.
Rohan Malhotra transferred Rs 2,40,000 to Anand Verma through an account associated with East Market.
"""

def get_or_create_sample_pdf() -> Path:
    fixtures_dir = Path(__file__).parent / "fixtures"
    fixtures_dir.mkdir(parents=True, exist_ok=True)
    pdf_path = fixtures_dir / "Sample_FIR_SentinelX.pdf"
    
    import pymupdf
    doc = pymupdf.open()
    page = doc.new_page(width=595, height=842)
    page.insert_text((50, 70), SAMPLE_FIR_TEXT, fontsize=11, fontname="helv")
    doc.save(str(pdf_path))
    doc.close()
    return pdf_path


def test_pdf_extraction_and_nlp():
    pdf_path = get_or_create_sample_pdf()
    assert pdf_path.exists(), "Sample_FIR_SentinelX.pdf must exist"

    with open(pdf_path, "rb") as f:
        pdf_bytes = f.read()

    # Step 2: PDF extraction
    parse_res = extract_text_from_pdf(pdf_bytes, filename="Sample_FIR_SentinelX.pdf")
    assert parse_res["extraction_status"] == "success", "PDF extraction failed"
    assert len(parse_res["text"]) > 100, "Extracted text is too short"

    # Step 3 & 4: Entities and relationships
    intel = extract_fir_intelligence(parse_res["text"])
    assert intel["entities_count"] >= 8, f"Expected >= 8 entities, got {intel['entities_count']}"
    assert intel["relationships_count"] >= 6, f"Expected >= 6 relationships, got {intel['relationships_count']}"

    entity_names = [e["name"].lower() for e in intel["entities"]]
    assert any("rohan malhotra" in name for name in entity_names), "Missing Rohan Malhotra"
    assert any("vikram singh" in name for name in entity_names), "Missing Vikram Singh"
    assert any("anand verma" in name for name in entity_names), "Missing Anand Verma"
    assert any("sameer khan" in name for name in entity_names), "Missing Sameer Khan"
    assert any("fir-2026-0471" in name for name in entity_names), "Missing FIR-2026-0471"

    # Step 5: NetworkX graph
    G = build_networkx_graph_from_extracted_data(intel["entities"], intel["relationships"])
    analytics = compute_graph_analytics(G)
    cyto = serialize_to_cytoscape_json(G, analytics)

    assert len(cyto["nodes"]) == G.number_of_nodes()
    assert len(cyto["edges"]) == G.number_of_edges()


def test_api_fir_upload_and_graph_endpoints():
    pdf_path = get_or_create_sample_pdf()
    
    with open(pdf_path, "rb") as f:
        response = client.post(
            "/api/fir/upload",
            files={"file": ("Sample_FIR_SentinelX.pdf", f, "application/pdf")},
            data={"document_title": "Sample FIR SentinelX"}
        )

    assert response.status_code == 200, f"Upload failed: {response.text}"
    data = response.json()
    doc_id = data["document_id"]
    assert doc_id.startswith("FIR-")
    assert data["status"] == "success"
    assert data["entities_count"] >= 8
    assert data["relationships_count"] >= 6

    # Step 6: Test GET /api/fir/{document_id}/graph
    fir_graph_res = client.get(f"/api/fir/{doc_id}/graph")
    assert fir_graph_res.status_code == 200, "FIR graph endpoint failed"
    fir_graph_data = fir_graph_res.json()
    assert "graph" in fir_graph_data
    nodes = fir_graph_data["graph"]["nodes"]
    edges = fir_graph_data["graph"]["edges"]

    node_labels = [n["label"] for n in nodes]
    
    # Step 7, 8, 9, 10, 11: Required entities present
    assert any("Rohan Malhotra" in l for l in node_labels), "Rohan Malhotra missing from graph"
    assert any("Vikram Singh" in l for l in node_labels), "Vikram Singh missing from graph"
    assert any("Anand Verma" in l for l in node_labels), "Anand Verma missing from graph"
    assert any("Sameer Khan" in l for l in node_labels), "Sameer Khan missing from graph"
    assert any("FIR-2026-0471" in l for l in node_labels), "FIR-2026-0471 missing from graph"

    # Step 12: Ensure seeded entities are NOT in the FIR graph
    seeded_names = ["Devraj", "Ghost", "Karan Blade", "Rajesh Shadow", "Farooq Czar", "Arjun Hawkeye", "Pooja Queen", "Kavita Falcon"]
    for label in node_labels:
        for seeded in seeded_names:
            assert seeded.lower() not in label.lower(), f"Seeded entity {seeded} leaked into FIR graph: {label}"

    # Step 6b: Test GET /api/graph?document_id={doc_id}
    query_graph_res = client.get(f"/api/graph?document_id={doc_id}")
    assert query_graph_res.status_code == 200
    q_data = query_graph_res.json()
    q_labels = [n["label"] for n in q_data["nodes"]]
    assert any("Rohan Malhotra" in l for l in q_labels)

    # Step 14: Ensure GET /api/graph without document_id still returns global seeded graph
    global_graph_res = client.get("/api/graph")
    assert global_graph_res.status_code == 200
    global_data = global_graph_res.json()
    assert len(global_data["nodes"]) > 0
    # Global graph contains seeded nodes
    global_labels = [n["label"] for n in global_data["nodes"]]
    assert any("Ghost" in l or "Blade" in l or "Shadow" in l for l in global_labels), "Global graph should contain seeded persons"

    # Node Details test
    rohan_node = next((n for n in nodes if "Rohan Malhotra" in n["label"]), None)
    assert rohan_node is not None
    node_detail_res = client.get(f"/api/graph/node/{rohan_node['id']}")
    assert node_detail_res.status_code == 200
    node_detail = node_detail_res.json()
    assert "Rohan Malhotra" in node_detail["name"]
    assert "ai_summary" in node_detail


if __name__ == "__main__":
    print("Running test_pdf_extraction_and_nlp...")
    test_pdf_extraction_and_nlp()
    print(" [+] Passed PDF extraction and NLP tests.")
    print("Running test_api_fir_upload_and_graph_endpoints...")
    test_api_fir_upload_and_graph_endpoints()
    print(" [+] Passed API and Graph tests.")
    print("\n" + "=" * 60)
    print("ALL SAMPLE_FIR_SENTINELX AUTOMATED TESTS PASSED SUCCESSFULLY!")
    print("=" * 60)
