"""
Phase 5: AI Relationship Inference
Uses node feature similarity (cosine similarity on engineered vectors)
to suggest hidden/latent connections between suspects.
"""
import logging
from typing import Optional

import numpy as np

logger = logging.getLogger("sentinelx.ai.relationship_inference")


def _build_node_vectors(nodes: list[dict], edges: list[dict]) -> dict[str, np.ndarray]:
    """
    Build feature vectors for each node based on:
    - Structural: degree, neighbor count
    - Attribute: risk_score, age
    - Contextual: relationship types connected to
    """
    # Build adjacency info
    adjacency = {}
    edge_types = {}

    for edge in edges:
        src = edge.get("source", "")
        tgt = edge.get("target", "")
        rel = edge.get("relation", "connected")
        weight = edge.get("weight", 1.0)

        if src not in adjacency:
            adjacency[src] = []
        if tgt not in adjacency:
            adjacency[tgt] = []

        adjacency[src].append((tgt, weight))
        adjacency[tgt].append((src, weight))

        if src not in edge_types:
            edge_types[src] = set()
        if tgt not in edge_types:
            edge_types[tgt] = set()

        edge_types[src].add(rel)
        edge_types[tgt].add(rel)

    # All unique relationship types
    all_rel_types = sorted(set(
        edge.get("relation", "connected") for edge in edges
    ))
    rel_type_index = {r: i for i, r in enumerate(all_rel_types)}

    vectors = {}

    for node in nodes:
        node_id = node.get("id", "")
        props = node.get("properties", {})

        # Feature vector components
        degree = len(adjacency.get(node_id, []))
        total_weight = sum(w for _, w in adjacency.get(node_id, []))
        risk_score = float(props.get("risk_score", 0)) / 100.0
        age = float(props.get("age", 35)) / 65.0  # normalize

        # One-hot encode relationship types
        rel_vector = [0.0] * len(all_rel_types)
        for rel in edge_types.get(node_id, set()):
            if rel in rel_type_index:
                rel_vector[rel_type_index[rel]] = 1.0

        # Node type encoding
        node_type = node.get("type", "Person")
        type_vec = [
            1.0 if node_type == "Person" else 0.0,
            1.0 if node_type == "Case" else 0.0,
        ]

        vector = [degree / 10.0, total_weight / 5.0, risk_score, age] + type_vec + rel_vector
        vectors[node_id] = np.array(vector)

    return vectors


def _cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    """Compute cosine similarity between two vectors."""
    dot = np.dot(a, b)
    norm = np.linalg.norm(a) * np.linalg.norm(b)
    if norm == 0:
        return 0.0
    return float(dot / norm)


def infer_hidden_relationships(
    nodes: list[dict],
    edges: list[dict],
    threshold: float = 0.75,
    max_suggestions: int = 10,
) -> list[dict]:
    """
    Find pairs of nodes that are NOT directly connected but have
    high structural similarity, suggesting a hidden relationship.
    """
    # Build direct connection set
    direct_connections = set()
    for edge in edges:
        src = edge.get("source", "")
        tgt = edge.get("target", "")
        direct_connections.add((src, tgt))
        direct_connections.add((tgt, src))

    # Build feature vectors
    vectors = _build_node_vectors(nodes, edges)

    # Only consider Person nodes for relationship inference
    person_ids = [
        n["id"] for n in nodes
        if n.get("type", "").lower() == "person" and n["id"] in vectors
    ]

    # Compute pairwise similarities for non-connected pairs
    suggestions = []
    for i, id_a in enumerate(person_ids):
        for id_b in person_ids[i + 1:]:
            # Skip if already directly connected
            if (id_a, id_b) in direct_connections:
                continue

            sim = _cosine_similarity(vectors[id_a], vectors[id_b])
            if sim >= threshold:
                # Find node labels
                name_a = next((n.get("label", id_a) for n in nodes if n["id"] == id_a), id_a)
                name_b = next((n.get("label", id_b) for n in nodes if n["id"] == id_b), id_b)

                suggestions.append({
                    "source_id": id_a,
                    "source_name": name_a,
                    "target_id": id_b,
                    "target_name": name_b,
                    "similarity_score": round(sim, 4),
                    "confidence": round(min(sim * 0.95, 0.95), 3),
                    "inferred_relation": "POTENTIAL_LINK",
                    "reason": (
                        f"Network structural analysis reveals {round(sim * 100, 1)}% similarity "
                        f"between {name_a} and {name_b}. Both share similar connectivity patterns, "
                        f"risk profiles, and relationship type distributions despite no direct "
                        f"documented connection."
                    )
                })

    # Sort by similarity and return top N
    suggestions.sort(key=lambda x: x["similarity_score"], reverse=True)
    return suggestions[:max_suggestions]


def find_common_neighbors(
    node_id: str,
    nodes: list[dict],
    edges: list[dict],
) -> list[dict]:
    """Find nodes that share the most neighbors with a given node."""
    # Build adjacency
    neighbors = {}
    for edge in edges:
        src = edge.get("source", "")
        tgt = edge.get("target", "")
        if src not in neighbors:
            neighbors[src] = set()
        if tgt not in neighbors:
            neighbors[tgt] = set()
        neighbors[src].add(tgt)
        neighbors[tgt].add(src)

    if node_id not in neighbors:
        return []

    target_neighbors = neighbors[node_id]
    results = []

    for other_id, other_neighbors in neighbors.items():
        if other_id == node_id:
            continue
        common = target_neighbors & other_neighbors
        if len(common) > 0:
            name = next((n.get("label", other_id) for n in nodes if n["id"] == other_id), other_id)
            results.append({
                "node_id": other_id,
                "name": name,
                "common_neighbors_count": len(common),
                "common_neighbors": list(common),
                "jaccard_similarity": round(
                    len(common) / len(target_neighbors | other_neighbors), 4
                )
            })

    results.sort(key=lambda x: x["common_neighbors_count"], reverse=True)
    return results[:10]
