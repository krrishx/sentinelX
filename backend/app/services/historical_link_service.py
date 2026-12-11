"""
Historical Link and Entity Resolution Service for SentinelX
Connects uploaded FIR intelligence networks to the historical / seeded database graph
via evidence-backed conservative entity resolution without inventing relationships.
"""
import logging
from typing import Dict, List, Any, Optional, Set, Tuple
import networkx as nx
from sqlalchemy.orm import Session

from app.models.person import Person
from app.models.case import Case
from app.models.relationship import Relationship
from app.services.entity_resolution import normalize_name, extract_alias_from_name
from app.services.graph_service import compute_graph_analytics, serialize_to_cytoscape_json

logger = logging.getLogger("sentinelx.historical_link")


class HistoricalEntityResolver:
    """
    Evidence-backed Entity Resolution engine matching FIR extracted entities
    against historical database records.
    """

    @staticmethod
    def resolve_entity(
        fir_entity: Dict[str, Any],
        db_persons: List[Person],
        db_cases: List[Case],
        fir_context: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Evaluates a single FIR entity against historical DB records.
        Returns explicit resolution dictionary with match_status: CONFIRMED, POSSIBLE, or NO_MATCH.
        """
        ent_id = fir_entity.get("id", "")
        raw_name = (fir_entity.get("label") or fir_entity.get("name") or "").strip()
        ent_type = (fir_entity.get("type") or fir_entity.get("entity_type") or "PERSON").upper()
        aliases = fir_entity.get("aliases", [])
        evidence_snippets = fir_entity.get("evidence_snippets", [])
        attributes = fir_entity.get("attributes", {})

        canonical_fir_name, extracted_aliases = extract_alias_from_name(raw_name)
        all_fir_aliases = list(set(aliases + extracted_aliases))
        norm_fir_name = normalize_name(canonical_fir_name).lower()

        # 1. Match against Historical Cases
        if ent_type in ("CASE", "FIR"):
            for case in db_cases:
                # Exact case ID match: e.g. "FIR-2026-104"
                if case.case_id.strip().lower() == raw_name.lower():
                    return {
                        "source_entity": raw_name,
                        "source_entity_id": ent_id,
                        "source_type": ent_type,
                        "historical_entity_id": f"C{case.id:03d}",
                        "historical_label": case.case_id,
                        "historical_type": "Case",
                        "match_status": "confirmed",
                        "confidence": 1.0,
                        "matched_by": ["exact_case_identifier"],
                        "matching_evidence": f"Exact case ID match with registered database record: {case.crime_type}",
                        "provenance": "historical_database"
                    }

        # 2. Match Persons / Suspects
        best_match: Optional[Dict[str, Any]] = None

        for person in db_persons:
            p_id = f"P{person.id:03d}"
            db_canonical, db_aliases = extract_alias_from_name(person.name)
            norm_db_name = normalize_name(db_canonical).lower()

            matched_factors = []
            confidence_score = 0.0

            # Exact normalized canonical name check
            exact_name_match = (norm_fir_name == norm_db_name and len(norm_fir_name) > 3)

            # Check alias matches
            alias_match = False
            for fa in all_fir_aliases:
                for da in db_aliases:
                    if fa.lower() == da.lower():
                        alias_match = True
                        matched_factors.append(f"shared_alias:{da}")
            for da in db_aliases:
                if da.lower() == norm_fir_name:
                    alias_match = True
                    matched_factors.append(f"alias_as_canonical:{da}")

            # Check address / location overlap if present
            location_corroboration = False
            if person.address and fir_context:
                fir_locations = [loc.lower() for loc in fir_context.get("locations", [])]
                for loc in fir_locations:
                    if loc and any(word in loc for word in person.address.lower().split() if len(word) > 4):
                        location_corroboration = True
                        matched_factors.append(f"location_corroboration:{loc}")

            if exact_name_match:
                matched_factors.append("normalized_canonical_name")
                if db_aliases:
                    matched_factors.append("corroborating_historical_profile")

                # If name is exact and has alias or corroboration in database
                if alias_match or db_aliases or location_corroboration:
                    match_status = "confirmed"
                    confidence_score = 0.95
                else:
                    # Name alone without corroborating attributes -> possible match
                    match_status = "possible"
                    confidence_score = 0.70

                match_result = {
                    "source_entity": raw_name,
                    "source_entity_id": ent_id,
                    "source_type": ent_type,
                    "historical_entity_id": p_id,
                    "historical_label": person.name,
                    "historical_type": "Person",
                    "match_status": match_status,
                    "confidence": confidence_score,
                    "matched_by": matched_factors,
                    "matching_evidence": f"Matched historical profile {person.name} ({p_id}) via {', '.join(matched_factors)}",
                    "provenance": "historical_database"
                }

                # Prioritize confirmed over possible
                if not best_match or (match_status == "confirmed" and best_match["match_status"] != "confirmed"):
                    best_match = match_result

            elif alias_match:
                match_result = {
                    "source_entity": raw_name,
                    "source_entity_id": ent_id,
                    "source_type": ent_type,
                    "historical_entity_id": p_id,
                    "historical_label": person.name,
                    "historical_type": "Person",
                    "match_status": "possible",
                    "confidence": 0.65,
                    "matched_by": matched_factors,
                    "matching_evidence": f"Matched alias against historical profile {person.name}",
                    "provenance": "historical_database"
                }
                if not best_match:
                    best_match = match_result

        if best_match:
            return best_match

        return {
            "source_entity": raw_name,
            "source_entity_id": ent_id,
            "source_type": ent_type,
            "historical_entity_id": None,
            "historical_label": None,
            "historical_type": None,
            "match_status": "no_match",
            "confidence": 0.0,
            "matched_by": [],
            "matching_evidence": "No corroborating record in historical intelligence repository",
            "provenance": "none"
        }


def build_connected_intelligence_graph(
    doc_id: str,
    fir_payload: Dict[str, Any],
    db: Session,
    depth: int = 1
) -> Dict[str, Any]:
    """
    Constructs a merged NetworkX Connected Intelligence Graph:
    G_current (FIR graph) + G_historical (verified historical subgraph at specified depth)
    connected via explicit HISTORICAL_LINK bridge edges with strict provenance.
    """
    # 1. Fetch DB data
    db_persons = db.query(Person).all()
    db_cases = db.query(Case).all()
    db_relationships = db.query(Relationship).all()

    person_by_id = {f"P{p.id:03d}": p for p in db_persons}
    case_by_id = {f"C{c.id:03d}": c for c in db_cases}

    # Build lookup map of DB relationships
    db_adj: Dict[str, List[Relationship]] = {}
    for r in db_relationships:
        db_adj.setdefault(r.source_entity, []).append(r)
        db_adj.setdefault(r.target_entity, []).append(r)

    # 2. Extract FIR graph nodes and edges
    cyto_fir = fir_payload.get("graph", {})
    fir_nodes = cyto_fir.get("nodes", [])
    fir_edges = cyto_fir.get("edges", [])

    # Collect FIR context for resolution
    fir_locations = [
        n.get("label", "") for n in fir_nodes
        if (n.get("type") or "").lower() == "location"
    ]
    fir_context = {"locations": fir_locations}

    # 3. Perform Entity Resolution for all FIR entities
    resolutions: List[Dict[str, Any]] = []
    matched_historical_node_ids: Set[str] = set()
    fir_to_historical_map: Dict[str, Dict[str, Any]] = {}

    for n in fir_nodes:
        res = HistoricalEntityResolver.resolve_entity(n, db_persons, db_cases, fir_context)
        resolutions.append(res)
        if res["match_status"] in ("confirmed", "possible") and res["historical_entity_id"]:
            matched_historical_node_ids.add(res["historical_entity_id"])
            fir_to_historical_map[n["id"]] = res

    # 4. Traverse Historical Database Subgraph up to specified Depth
    # Depth 1: Matched historical nodes + their direct neighbors (cases, associates)
    # Depth 2: Neighbors of neighbors
    historical_nodes_to_include: Set[str] = set(matched_historical_node_ids)
    historical_edges_to_include: Set[int] = set()

    current_layer = set(matched_historical_node_ids)
    for d in range(depth):
        next_layer = set()
        for node_id in current_layer:
            for rel in db_adj.get(node_id, []):
                historical_edges_to_include.add(rel.id)
                other_id = rel.target_entity if rel.source_entity == node_id else rel.source_entity
                if other_id not in historical_nodes_to_include:
                    historical_nodes_to_include.add(other_id)
                    next_layer.add(other_id)
        current_layer = next_layer

    # 5. Build Combined NetworkX Graph
    G_combined = nx.Graph()

    # (a) Add Current FIR Nodes with provenance
    for n in fir_nodes:
        node_id = n["id"]
        res_info = fir_to_historical_map.get(node_id)
        G_combined.add_node(
            node_id,
            label=n.get("label", node_id),
            entity_type=n.get("type", "person").lower(),
            risk_score=n.get("risk_score", 50.0),
            risk_tier=n.get("risk_tier", "MODERATE"),
            aliases=n.get("aliases", []),
            mentions=n.get("mentions", 1),
            provenance="current_fir",
            is_current_fir=True,
            is_historical=False,
            match_status=res_info["match_status"] if res_info else "no_match",
            historical_match=res_info,
            key_risk_drivers=n.get("key_risk_drivers", []),
            shap_explanation=n.get("shap_explanation")
        )

    # (b) Add Current FIR Edges
    for e in fir_edges:
        src = e["source"]
        tgt = e["target"]
        if src in G_combined and tgt in G_combined:
            G_combined.add_edge(
                src,
                tgt,
                id=e.get("id", f"fir_e_{src}_{tgt}"),
                relationship_type=e.get("type", "OPERATES_WITH"),
                confidence=e.get("confidence", 0.85),
                evidence=e.get("evidence", "Documented in current FIR"),
                weight=e.get("confidence", 0.85),
                provenance="current_fir",
                is_historical=False
            )

    # (c) Add Historical DB Nodes
    for h_id in historical_nodes_to_include:
        # Check if it's a Person
        if h_id in person_by_id:
            p = person_by_id[h_id]
            G_combined.add_node(
                h_id,
                label=p.name,
                entity_type="person",
                risk_score=p.risk_score,
                risk_tier="CRITICAL" if p.risk_score >= 85 else ("ELEVATED" if p.risk_score >= 70 else "MODERATE"),
                aliases=[],
                mentions=1,
                provenance="historical_database",
                is_current_fir=False,
                is_historical=True,
                address=p.address,
                age=p.age
            )
        elif h_id in case_by_id:
            c = case_by_id[h_id]
            G_combined.add_node(
                h_id,
                label=c.case_id,
                entity_type="case",
                risk_score=75.0,
                risk_tier="ELEVATED",
                provenance="historical_database",
                is_current_fir=False,
                is_historical=True,
                crime_type=c.crime_type,
                case_date=str(c.date) if c.date else None,
                location=c.location
            )

    # (d) Add HISTORICAL_LINK Bridge Edges (FIR entity -> Historical Entity)
    for fir_id, res in fir_to_historical_map.items():
        h_id = res["historical_entity_id"]
        if fir_id in G_combined and h_id in G_combined:
            bridge_edge_id = f"bridge_{fir_id}_{h_id}"
            G_combined.add_edge(
                fir_id,
                h_id,
                id=bridge_edge_id,
                relationship_type="HISTORICAL_LINK",
                confidence=res["confidence"],
                evidence=res["matching_evidence"],
                weight=res["confidence"],
                provenance="entity_resolution",
                match_status=res["match_status"],
                matched_by=res["matched_by"],
                is_historical=False,
                is_bridge=True
            )

    # (e) Add Verified Historical Edges from Database
    for rel_id in historical_edges_to_include:
        rel = next((r for r in db_relationships if r.id == rel_id), None)
        if rel and rel.source_entity in G_combined and rel.target_entity in G_combined:
            G_combined.add_edge(
                rel.source_entity,
                rel.target_entity,
                id=f"hist_e_{rel.id}_{rel.source_entity}_{rel.target_entity}",
                relationship_type=rel.relationship_type,
                confidence=rel.weight,
                evidence=rel.reason or f"Documented historical intelligence link ({rel.relationship_type})",
                weight=rel.weight,
                provenance="historical_database",
                is_historical=True,
                is_bridge=False
            )

    # 6. Compute Topological Analytics & Serialize
    analytics = compute_graph_analytics(G_combined)
    cyto_json = serialize_to_cytoscape_json(G_combined, analytics)

    # Augment Cytoscape nodes and edges with provenance & metadata
    for node in cyto_json["nodes"]:
        n_id = node["id"]
        n_data = G_combined.nodes.get(n_id, {})
        node["provenance"] = n_data.get("provenance", "current_fir")
        node["is_current_fir"] = n_data.get("is_current_fir", False)
        node["is_historical"] = n_data.get("is_historical", False)
        node["match_status"] = n_data.get("match_status")
        node["historical_match"] = n_data.get("historical_match")
        node["risk_score"] = n_data.get("risk_score", node.get("risk_score", 50.0))
        node["risk_tier"] = n_data.get("risk_tier", "MODERATE")
        node["crime_type"] = n_data.get("crime_type")
        node["case_date"] = n_data.get("case_date")
        node["location"] = n_data.get("location")
        node["address"] = n_data.get("address")
        node["age"] = n_data.get("age")
        node["key_risk_drivers"] = n_data.get("key_risk_drivers", [])
        node["shap_explanation"] = n_data.get("shap_explanation")

    for edge in cyto_json["edges"]:
        u = edge["source"]
        v = edge["target"]
        e_data = G_combined.get_edge_data(u, v) or {}
        edge["provenance"] = e_data.get("provenance", "current_fir")
        edge["is_historical"] = e_data.get("is_historical", False)
        edge["is_bridge"] = e_data.get("is_bridge", False)
        edge["match_status"] = e_data.get("match_status")
        edge["matched_by"] = e_data.get("matched_by", [])
        edge["evidence"] = e_data.get("evidence", edge.get("evidence", ""))

    # 7. Summary metrics
    confirmed_count = sum(1 for r in resolutions if r["match_status"] == "confirmed")
    possible_count = sum(1 for r in resolutions if r["match_status"] == "possible")
    no_match_count = sum(1 for r in resolutions if r["match_status"] == "no_match")
    connected_cases_count = len([nid for nid in historical_nodes_to_include if nid.startswith("C")])

    return {
        "document_id": doc_id,
        "mode": "connected_intelligence",
        "depth": depth,
        "resolutions": resolutions,
        "resolution_summary": {
            "confirmed_matches": confirmed_count,
            "possible_matches": possible_count,
            "no_matches": no_match_count,
            "connected_historical_entities": len(matched_historical_node_ids),
            "connected_historical_cases": connected_cases_count,
            "total_historical_nodes_added": len(historical_nodes_to_include)
        },
        "graph": cyto_json
    }
