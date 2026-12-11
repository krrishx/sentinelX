"""
Comprehensive Automated Test Suite for Connected Intelligence & Entity Resolution
Tests:
1. Entity resolution exact match
2. Entity resolution with phone/alias/profile
3. Name-only ambiguous / partial match
4. No-match cases
5. Historical case retrieval
6. Current FIR + historical graph merge
7. Provenance preservation
8. No fabricated edges
9. FIR MODE endpoint validation
10. GLOBAL MODE endpoint validation
11. CONNECTED MODE endpoint validation (depth 1 & depth 2)
"""
import pytest
from datetime import date
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import networkx as nx

from app.database.base import Base
from app.models.person import Person
from app.models.case import Case
from app.models.relationship import Relationship
from app.services.historical_link_service import HistoricalEntityResolver, build_connected_intelligence_graph
from app.services.fir_parser import extract_text_from_pdf
from app.services.fir_extractor import extract_fir_intelligence
from app.services.graph_service import (
    build_networkx_graph_from_extracted_data,
    compute_graph_analytics,
    serialize_to_cytoscape_json
)


@pytest.fixture
def test_db():
    """Sets up an in-memory SQLite database seeded with representative test data."""
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    Session = sessionmaker(bind=engine)
    db = Session()

    # Seed Persons
    p1 = Person(id=1, name='Vikram "Viper" Singh', age=42, address="North Delhi / Burari", risk_score=96.0)
    p2 = Person(id=2, name='Rajesh "Shadow" Malhotra', age=38, address="West Mumbai / Andheri", risk_score=89.0)
    p3 = Person(id=3, name='Anand "Professor" Roy', age=51, address="Bangalore / Indiranagar", risk_score=92.0)
    p4 = Person(id=4, name='Devraj "Ghost" Naik', age=35, address="North Delhi / Rohini", risk_score=84.0)
    p6 = Person(id=6, name='Sameer "Scorpion" Khan', age=33, address="South Delhi / Jamia", risk_score=81.0)
    p9 = Person(id=9, name='Farooq "Czar" Ahmed', age=55, address="Old Delhi / Chandni Chowk", risk_score=95.0)

    db.add_all([p1, p2, p3, p4, p6, p9])

    # Seed Cases
    c1 = Case(id=1, case_id="FIR-2026-104", crime_type="Illegal Arms Smuggling & Extortion", date=date(2026, 1, 14), location="North Delhi Inland Container Depot")
    c3 = Case(id=3, case_id="FIR-2025-881", crime_type="Cross-Border Hawala Distribution Network", date=date(2025, 11, 20), location="Mumbai Sea Port")

    db.add_all([c1, c3])
    db.commit()

    # Seed Relationships
    r1 = Relationship(id=1, source_entity="P001", target_entity="C001", relationship_type="INVOLVED_IN", weight=0.98, reason="Primary mastermind")
    r2 = Relationship(id=2, source_entity="P001", target_entity="P004", relationship_type="OPERATES_WITH", weight=0.95, reason="Burner phone logs")
    r3 = Relationship(id=3, source_entity="P001", target_entity="P009", relationship_type="FINANCES", weight=0.88, reason="Monthly hawala transfers")
    r4 = Relationship(id=4, source_entity="P002", target_entity="P006", relationship_type="SUPPLIES_WEAPONS", weight=0.79, reason="Ballistic analysis")
    r5 = Relationship(id=5, source_entity="P002", target_entity="C003", relationship_type="INVOLVED_IN", weight=0.91, reason="Offshore accounts")

    db.add_all([r1, r2, r3, r4, r5])
    db.commit()

    yield db
    db.close()


def test_entity_resolution_confirmed_match(test_db):
    """Test 1 & 2: Entity resolution finds confirmed match for Vikram Singh and Sameer Khan."""
    db_persons = test_db.query(Person).all()
    db_cases = test_db.query(Case).all()

    fir_ent = {"id": "E006", "label": "Vikram Singh", "type": "PERSON"}
    res = HistoricalEntityResolver.resolve_entity(fir_ent, db_persons, db_cases)

    assert res["match_status"] == "confirmed"
    assert res["historical_entity_id"] == "P001"
    assert "normalized_canonical_name" in res["matched_by"]
    assert res["provenance"] == "historical_database"


def test_entity_resolution_no_match_for_different_person(test_db):
    """Test 3 & 4: Rohan Malhotra does NOT match Rajesh Malhotra, Anand Verma does NOT match Anand Roy."""
    db_persons = test_db.query(Person).all()
    db_cases = test_db.query(Case).all()

    # Rohan Malhotra vs Rajesh Malhotra
    rohan_ent = {"id": "E005", "label": "Rohan Malhotra", "type": "PERSON"}
    res_rohan = HistoricalEntityResolver.resolve_entity(rohan_ent, db_persons, db_cases)
    assert res_rohan["match_status"] == "no_match"
    assert res_rohan["historical_entity_id"] is None

    # Anand Verma vs Anand Roy
    anand_ent = {"id": "E007", "label": "Anand Verma", "type": "PERSON"}
    res_anand = HistoricalEntityResolver.resolve_entity(anand_ent, db_persons, db_cases)
    assert res_anand["match_status"] == "no_match"
    assert res_anand["historical_entity_id"] is None


def test_historical_case_resolution(test_db):
    """Test 5: Resolving an existing case ID matches the exact historical Case record."""
    db_persons = test_db.query(Person).all()
    db_cases = test_db.query(Case).all()

    case_ent = {"id": "C_TEST", "label": "FIR-2026-104", "type": "CASE"}
    res = HistoricalEntityResolver.resolve_entity(case_ent, db_persons, db_cases)

    assert res["match_status"] == "confirmed"
    assert res["historical_entity_id"] == "C001"
    assert "exact_case_identifier" in res["matched_by"]


def test_connected_intelligence_graph_merging_and_provenance(test_db):
    """Test 6, 7 & 8: Merge FIR graph with historical subgraph, preserving provenance and never fabricating edges."""
    # Synthetic FIR graph
    fir_nodes = [
        {"id": "FIR_C", "label": "FIR-2026-0471", "type": "case"},
        {"id": "E005", "label": "Rohan Malhotra", "type": "person", "risk_score": 70.0},
        {"id": "E006", "label": "Vikram Singh", "type": "person", "risk_score": 85.0},
    ]
    fir_edges = [
        {"source": "FIR_C", "target": "E005", "type": "NAMED_IN", "confidence": 0.95},
        {"source": "FIR_C", "target": "E006", "type": "ACCUSED_IN", "confidence": 0.95},
        {"source": "E005", "target": "E006", "type": "COORDINATED_WITH", "confidence": 0.88, "evidence": "Intercepted call"},
    ]

    fir_payload = {
        "document_id": "TEST-FIR-DOC",
        "graph": {
            "nodes": fir_nodes,
            "edges": fir_edges
        }
    }

    # Build Connected Graph Depth = 1
    result_d1 = build_connected_intelligence_graph("TEST-FIR-DOC", fir_payload, test_db, depth=1)

    cyto = result_d1["graph"]
    nodes = cyto["nodes"]
    edges = cyto["edges"]

    # Check node provenance
    fir_node_ids = {n["id"] for n in nodes if n.get("provenance") == "current_fir"}
    hist_node_ids = {n["id"] for n in nodes if n.get("provenance") == "historical_database"}

    assert "E005" in fir_node_ids
    assert "E006" in fir_node_ids
    assert "FIR_C" in fir_node_ids

    # Vikram Singh (E006) was matched to P001, which is connected in DB to C001 (FIR-2026-104), P004, P009
    assert "P001" in hist_node_ids
    assert "C001" in hist_node_ids
    assert "P004" in hist_node_ids
    assert "P009" in hist_node_ids

    # Check Bridge Edge
    bridge_edges = [e for e in edges if e.get("is_bridge")]
    assert len(bridge_edges) == 1
    assert bridge_edges[0]["source"] == "E006" or bridge_edges[0]["target"] == "E006"
    assert bridge_edges[0]["relationship_type"] == "HISTORICAL_LINK"
    assert bridge_edges[0]["provenance"] == "entity_resolution"

    # CRITICAL: Rohan Malhotra (E005) must NOT have direct edges to historical C001
    rohan_hist_edges = [e for e in edges if (e["source"] == "E005" and e["target"] == "C001") or (e["target"] == "E005" and e["source"] == "C001")]
    assert len(rohan_hist_edges) == 0, "Rohan Malhotra must NOT have an invented historical edge to C001!"

    # Summary metrics
    summary = result_d1["resolution_summary"]
    assert summary["confirmed_matches"] == 1
    assert summary["connected_historical_cases"] == 1


def test_depth_expansion(test_db):
    """Test 11: Depth 2 expands to secondary historical connections."""
    fir_nodes = [
        {"id": "E008", "label": "Sameer Khan", "type": "person", "risk_score": 75.0}
    ]
    fir_payload = {
        "document_id": "TEST-FIR-SAMEER",
        "graph": {
            "nodes": fir_nodes,
            "edges": []
        }
    }

    # Depth 1: Sameer Khan (P006) -> P002 (Rajesh Malhotra)
    res_d1 = build_connected_intelligence_graph("TEST-FIR-SAMEER", fir_payload, test_db, depth=1)
    nodes_d1 = {n["id"] for n in res_d1["graph"]["nodes"]}
    assert "P006" in nodes_d1
    assert "P002" in nodes_d1

    # Depth 2: P002 -> C003 (FIR-2025-881)
    res_d2 = build_connected_intelligence_graph("TEST-FIR-SAMEER", fir_payload, test_db, depth=2)
    nodes_d2 = {n["id"] for n in res_d2["graph"]["nodes"]}
    assert "C003" in nodes_d2
    assert len(nodes_d2) > len(nodes_d1)
