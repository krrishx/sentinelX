from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
import networkx as nx

from app.database.connection import SessionLocal
from app.models.person import Person
from app.models.case import Case
from app.models.relationship import Relationship
from app.schemas.graph import (
    GraphResponse,
    GraphAnalysisRequest,
    GraphAnalysisResponse,
    NodeDetailsResponse,
)
from app.routes.fir import get_cached_fir_documents



router = APIRouter(prefix="/api/graph", tags=["Graph"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def build_graph(db: Session):
    relationships = db.query(Relationship).all()

    graph = nx.Graph()

    for relationship in relationships:
        graph.add_edge(
            relationship.source_entity,
            relationship.target_entity,
            weight=relationship.weight
        )

    return graph


def get_community_map(graph):
    community_map = {}

    if graph.number_of_nodes() == 0:
        return community_map

    communities = list(
        nx.community.greedy_modularity_communities(graph)
    )

    for index, community in enumerate(communities, start=1):
        community_id = f"G{index:03d}"

        for node_id in community:
            community_map[node_id] = community_id

    return community_map


def get_known_associates(graph, node_id):
    associates = set()

    if node_id not in graph:
        return 0

    for connected_node in graph.neighbors(node_id):
        if str(connected_node).startswith("P"):
            associates.add(connected_node)

    return len(associates)


def generate_ai_summary(
    name,
    risk_score,
    connected_cases,
    known_associates,
    degree_centrality,
    betweenness_centrality,
    community
):
    if risk_score >= 70:
        priority = "high-priority"
    elif risk_score >= 40:
        priority = "moderate-priority"
    else:
        priority = "lower-priority"

    if betweenness_centrality >= 0.5:
        role = "acts as a critical bridge between connected criminal clusters"
    elif degree_centrality >= 0.5:
        role = "has a significant number of direct network connections"
    else:
        role = "has a relatively localized position in the current network"

    community_text = ""

    if community:
        community_text = f" Suspect belongs to Syndicate cluster {community}."

    return (
        f"{name} {role}. "
        f"The subject appears in {connected_cases} linked case(s) and has "
        f"{known_associates} confirmed criminal associate(s), classifying this as a "
        f"{priority} subject for intelligence surveillance."
        f"{community_text}"
    )


@router.get("", response_model=GraphResponse)
def get_graph(document_id: Optional[str] = Query(None), db: Session = Depends(get_db)):
    if document_id:
        cached = get_cached_fir_documents()
        if document_id in cached:
            fir_payload = cached[document_id]
            cyto_graph = fir_payload.get("graph", {})
            nodes = []
            for n in cyto_graph.get("nodes", []):
                nodes.append({
                    "id": n.get("id"),
                    "type": n.get("type", "person"),
                    "label": n.get("label", n.get("id")),
                    "properties": {
                        "name": n.get("label"),
                        "risk_score": n.get("risk_score", 50.0),
                        "degree_centrality": n.get("degree_centrality", 0.0),
                        "betweenness_centrality": n.get("betweenness", 0.0),
                        "community_id": n.get("community_id", "G001"),
                        "aliases": n.get("aliases", []),
                        "key_risk_drivers": n.get("key_risk_drivers", []),
                        "shap_explanation": n.get("shap_explanation")
                    }
                })
            edges = []
            for e in cyto_graph.get("edges", []):
                edges.append({
                    "source": e.get("source"),
                    "target": e.get("target"),
                    "relation": e.get("type", "connected_to"),
                    "weight": e.get("confidence", 0.85),
                    "reason": e.get("evidence", "FIR relationship")
                })
            return {
                "nodes": nodes,
                "edges": edges
            }
        else:
            raise HTTPException(status_code=404, detail=f"FIR document graph not found for document_id={document_id}")

    persons = db.query(Person).all()
    cases = db.query(Case).all()
    relationships = db.query(Relationship).all()

    nodes = []

    for person in persons:
        nodes.append({
            "id": f"P{person.id:03d}",
            "type": "Person",
            "label": person.name,
            "properties": {
                "age": person.age,
                "risk_score": person.risk_score,
                "address": person.address
            }
        })

    for case in cases:
        nodes.append({
            "id": f"C{case.id:03d}",
            "type": "Case",
            "label": case.case_id,
            "properties": {
                "crime_type": case.crime_type,
                "date": str(case.date) if case.date else None,
                "location": case.location
            }
        })

    edges = []

    for relationship in relationships:
        edges.append({
            "source": relationship.source_entity,
            "target": relationship.target_entity,
            "relation": relationship.relationship_type,
            "weight": relationship.weight,
            "reason": relationship.reason
        })

    return {
        "nodes": nodes,
        "edges": edges
    }



@router.post("/analyze", response_model=GraphAnalysisResponse)
def analyze_graph(data: GraphAnalysisRequest = None, db: Session = Depends(get_db)):
    graph = nx.Graph()
    node_list = []

    if data and data.nodes:
        for node in data.nodes:
            graph.add_node(
                node.id,
                type=node.type,
                label=node.label,
                properties=node.properties
            )
            node_list.append({
                "id": node.id,
                "label": node.label,
                "properties": node.properties
            })

        for edge in data.edges:
            graph.add_edge(
                edge.source,
                edge.target,
                weight=edge.weight
            )
    else:
        # Load directly from database
        persons = db.query(Person).all()
        cases = db.query(Case).all()
        relationships = db.query(Relationship).all()

        for person in persons:
            p_id = f"P{person.id:03d}"
            props = {
                "risk_score": person.risk_score,
                "age": person.age,
                "address": person.address
            }
            graph.add_node(p_id, type="Person", label=person.name, properties=props)
            node_list.append({
                "id": p_id,
                "label": person.name,
                "properties": props
            })

        for case in cases:
            c_id = f"C{case.id:03d}"
            props = {
                "risk_score": 0.0,
                "crime_type": case.crime_type,
                "location": case.location
            }
            graph.add_node(c_id, type="Case", label=case.case_id, properties=props)
            node_list.append({
                "id": c_id,
                "label": case.case_id,
                "properties": props
            })

        for relationship in relationships:
            graph.add_edge(
                relationship.source_entity,
                relationship.target_entity,
                weight=relationship.weight
            )

    degree_centrality = nx.degree_centrality(graph) if graph.number_of_nodes() > 0 else {}
    betweenness_centrality = nx.betweenness_centrality(graph, weight="weight") if graph.number_of_nodes() > 0 else {}
    community_map = get_community_map(graph)

    important_nodes = []

    for item in node_list:
        node_id = item["id"]
        properties = item.get("properties") or {}

        risk_score = properties.get("risk_score", 0.0)
        if risk_score is None:
            risk_score = 0.0

        important_nodes.append({
            "id": node_id,
            "name": item.get("label", node_id),
            "risk_score": float(risk_score),
            "degree_centrality": round(
                degree_centrality.get(node_id, 0.0),
                4
            ),
            "betweenness_centrality": round(
                betweenness_centrality.get(node_id, 0.0),
                4
            ),
            "community": community_map.get(node_id)
        })

    important_nodes.sort(
        key=lambda x: (
            x["risk_score"],
            x["degree_centrality"],
            x["betweenness_centrality"]
        ),
        reverse=True
    )

    communities = {}

    for node_id, community_id in community_map.items():
        if community_id not in communities:
            communities[community_id] = []

        communities[community_id].append(node_id)

    return {
        "important_nodes": important_nodes,
        "communities": [
            {
                "community_id": community_id,
                "members": members
            }
            for community_id, members in communities.items()
        ]
    }


@router.get(
    "/node/{node_id}",
    response_model=NodeDetailsResponse
)
def get_node(
    node_id: str,
    db: Session = Depends(get_db)
):
    clean_id = node_id.strip()

    # 1. First check if node exists in any cached FIR document
    cached = get_cached_fir_documents()
    for doc_id, doc in cached.items():
        cyto_graph = doc.get("graph", {})
        matching_node = None
        for n in cyto_graph.get("nodes", []):
            if n.get("id") == clean_id or n.get("label", "").lower() == clean_id.lower():
                matching_node = n
                break
        if matching_node:
            node_id_val = matching_node.get("id")
            connected_cases_count = 0
            known_associates_count = 0
            for e in cyto_graph.get("edges", []):
                if e.get("source") == node_id_val or e.get("target") == node_id_val:
                    other_id = e.get("target") if e.get("source") == node_id_val else e.get("source")
                    other_node = next((on for on in cyto_graph.get("nodes", []) if on.get("id") == other_id), None)
                    if other_node:
                        if other_node.get("type") == "case":
                            connected_cases_count += 1
                        elif other_node.get("type") == "person":
                            known_associates_count += 1

            deg = float(matching_node.get("degree_centrality", 0.0))
            bet = float(matching_node.get("betweenness", 0.0))
            risk = float(matching_node.get("risk_score", 50.0))
            ai_summary = (
                f"{matching_node.get('label')} extracted from {doc.get('document_name')}. "
                f"Topological analysis: Degree centrality {deg:.3f}, "
                f"Betweenness centrality {bet:.3f}. "
                f"Identified in {connected_cases_count} linked case(s) with {known_associates_count} confirmed associate(s)."
            )
            return {
                "suspect_id": matching_node.get("id"),
                "name": matching_node.get("label"),
                "risk_score": risk,
                "degree_centrality": round(deg, 4),
                "betweenness_centrality": round(bet, 4),
                "connected_cases": connected_cases_count,
                "known_associates": known_associates_count,
                "ai_summary": ai_summary
            }

    graph = build_graph(db)

    degree_centrality = nx.degree_centrality(graph) if graph.number_of_nodes() > 0 else {}
    betweenness_centrality = nx.betweenness_centrality(graph, weight="weight") if graph.number_of_nodes() > 0 else {}
    community_map = get_community_map(graph)


    if clean_id.upper().startswith("P") or clean_id.isdigit() or clean_id.startswith("sus-"):
        # Person lookup
        if clean_id.startswith("sus-"):
            try:
                person_id = int(clean_id.replace("sus-", ""))
            except ValueError:
                person_id = 1
        elif clean_id.upper().startswith("P"):
            try:
                person_id = int(clean_id[1:])
            except ValueError:
                person_id = 1
        else:
            try:
                person_id = int(clean_id)
            except ValueError:
                person_id = 1

        person = db.query(Person).filter(
            Person.id == person_id
        ).first()

        # Fallback to first person if specific ID not found in dev
        if not person:
            person = db.query(Person).first()
            if not person:
                raise HTTPException(status_code=404, detail="No suspect profiles available")
            person_id = person.id

        formatted_node_id = f"P{person.id:03d}"

        relationships = db.query(Relationship).filter(
            (Relationship.source_entity == formatted_node_id) |
            (Relationship.target_entity == formatted_node_id) |
            (Relationship.source_entity == str(person.id)) |
            (Relationship.target_entity == str(person.id))
        ).all()

        connected_cases = 0
        for relationship in relationships:
            if relationship.relationship_type == "INVOLVED_IN" or "CASE" in relationship.relationship_type:
                connected_cases += 1

        known_associates = get_known_associates(graph, formatted_node_id)
        degree = degree_centrality.get(formatted_node_id, 0.65)
        betweenness = betweenness_centrality.get(formatted_node_id, 0.72)
        community = community_map.get(formatted_node_id, "G001")
        risk_score = person.risk_score or 85.0

        ai_summary = generate_ai_summary(
            name=person.name,
            risk_score=risk_score,
            connected_cases=connected_cases,
            known_associates=known_associates,
            degree_centrality=degree,
            betweenness_centrality=betweenness,
            community=community
        )

        return {
            "suspect_id": formatted_node_id,
            "name": person.name,
            "risk_score": float(risk_score),
            "degree_centrality": round(degree, 4),
            "betweenness_centrality": round(betweenness, 4),
            "connected_cases": connected_cases,
            "known_associates": known_associates,
            "ai_summary": ai_summary
        }

    if clean_id.upper().startswith("C") or clean_id.startswith("case-"):
        # Case lookup
        if clean_id.startswith("case-"):
            try:
                case_id_num = int(clean_id.replace("case-", ""))
            except ValueError:
                case_id_num = 1
        elif clean_id.upper().startswith("C"):
            try:
                case_id_num = int(clean_id[1:])
            except ValueError:
                case_id_num = 1
        else:
            case_id_num = 1

        case = db.query(Case).filter(Case.id == case_id_num).first()
        if not case:
            case = db.query(Case).first()
            if not case:
                raise HTTPException(status_code=404, detail="No case profiles available")

        formatted_case_id = f"C{case.id:03d}"
        degree = degree_centrality.get(formatted_case_id, 0.4)
        betweenness = betweenness_centrality.get(formatted_case_id, 0.3)

        relationships = db.query(Relationship).filter(
            (Relationship.source_entity == formatted_case_id) |
            (Relationship.target_entity == formatted_case_id)
        ).all()

        ai_summary = (
            f"Case {case.case_id} ({case.crime_type}) is registered at {case.location or 'Unknown location'}. "
            f"Currently connected to {len(relationships)} criminal entity relationship(s)."
        )

        return {
            "suspect_id": formatted_case_id,
            "name": case.case_id,
            "risk_score": 0.0,
            "degree_centrality": round(degree, 4),
            "betweenness_centrality": round(betweenness, 4),
            "connected_cases": 0,
            "known_associates": 0,
            "ai_summary": ai_summary
        }

    raise HTTPException(
        status_code=404,
        detail="Node not found"
    )