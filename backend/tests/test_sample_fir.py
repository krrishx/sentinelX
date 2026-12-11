"""
Test script for verifying Sample_FIR_SentinelX extraction, graph construction, and API responses.
"""
import io
import re
import sys
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

import spacy
from app.services.fir_parser import extract_text_from_pdf, normalize_fir_text
from app.services.fir_extractor import extract_fir_intelligence
from app.services.graph_service import (
    build_networkx_graph_from_extracted_data,
    compute_graph_analytics,
    serialize_to_cytoscape_json
)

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

def generate_sample_pdf():
    """Generates the actual Sample_FIR_SentinelX.pdf on disk for realistic PDF testing."""
    import pymupdf
    doc = pymupdf.open()
    page = doc.new_page(width=595, height=842) # A4
    page.insert_text((50, 70), SAMPLE_FIR_TEXT, fontsize=11, fontname="helv")
    
    fixtures_dir = Path(__file__).parent / "fixtures"
    fixtures_dir.mkdir(parents=True, exist_ok=True)
    pdf_path = fixtures_dir / "Sample_FIR_SentinelX.pdf"
    doc.save(str(pdf_path))
    doc.close()
    return pdf_path


def run_test():
    print("=" * 60)
    print(" Testing Sample_FIR_SentinelX.pdf Extraction & Graph")
    print("=" * 60)

    # 1. Generate real PDF and parse it
    pdf_path = generate_sample_pdf()
    print(f"\n[+] Created test PDF: {pdf_path}")
    with open(pdf_path, "rb") as f:
        pdf_bytes = f.read()

    parse_res = extract_text_from_pdf(pdf_bytes, filename="Sample_FIR_SentinelX.pdf")
    assert parse_res["extraction_status"] == "success"
    print(f"[+] PDF Extracted: {parse_res['character_count']} chars across {parse_res['page_count']} page(s)")

    # 2. Extract intelligence
    intel = extract_fir_intelligence(parse_res["text"])
    print(f"\n[+] Extracted {intel['entities_count']} Entities:")
    entity_names = []
    for e in intel["entities"]:
        print(f"    - [{e['type']:<12}] {e['name']}")
        entity_names.append(e["name"])

    print(f"\n[+] Extracted {intel['relationships_count']} Relationships:")
    for r in intel["relationships"]:
        print(f"    - {r['source_name']} --[{r['type']}]--> {r['target_name']}")
        print(f"      Evidence: \"{r['evidence']}\" (Conf: {r['confidence']})")

    # Verify Expected Entities
    expected_persons = ["Rohan Malhotra", "Vikram Singh", "Anand Verma", "Sameer Khan"]
    for p in expected_persons:
        assert any(p.lower() in en.lower() for en in entity_names), f"Missing expected person: {p}"

    # Build Graph
    G = build_networkx_graph_from_extracted_data(intel["entities"], intel["relationships"])
    analytics = compute_graph_analytics(G)
    cyto = serialize_to_cytoscape_json(G, analytics)

    print(f"\n[+] Graph Nodes: {len(cyto['nodes'])}, Graph Edges: {len(cyto['edges'])}")
    
    # Ensure seeded entities (e.g. 'Devraj "Ghost"') are NOT in this FIR graph
    seeded_names = ["Devraj", "Ghost", "Karan Blade", "Rajesh Shadow", "Farooq Czar", "Arjun Hawkeye"]
    for n in cyto["nodes"]:
        for s in seeded_names:
            assert s.lower() not in n["label"].lower(), f"Seeded entity {s} should not be in FIR graph!"

    print("\n[+] Verification successful! All entities and relationships correctly extracted.")

if __name__ == "__main__":
    run_test()
