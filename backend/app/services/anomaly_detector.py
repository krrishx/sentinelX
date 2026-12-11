"""
Phase 6: Anomaly Detection in Criminal Networks
Uses Isolation Forest to flag outlier nodes with unusual connectivity/behavior patterns.
"""
import logging
from typing import Optional

import numpy as np

logger = logging.getLogger("sentinelx.ai.anomaly_detector")


def detect_anomalies(
    nodes: list[dict],
    edges: list[dict],
    contamination: float = 0.15,
) -> list[dict]:
    """
    Detect anomalous nodes in the criminal network using Isolation Forest.
    Anomalies are nodes with unusual feature combinations relative to the rest.
    """
    from sklearn.ensemble import IsolationForest

    if len(nodes) < 5:
        return []

    # Build adjacency info
    degree_map = {}
    weight_map = {}
    for edge in edges:
        src = edge.get("source", "")
        tgt = edge.get("target", "")
        w = edge.get("weight", 1.0)

        degree_map[src] = degree_map.get(src, 0) + 1
        degree_map[tgt] = degree_map.get(tgt, 0) + 1
        weight_map[src] = weight_map.get(src, 0) + w
        weight_map[tgt] = weight_map.get(tgt, 0) + w

    # Build feature matrix
    node_ids = []
    feature_matrix = []

    for node in nodes:
        node_id = node.get("id", "")
        props = node.get("properties", {})

        degree = degree_map.get(node_id, 0)
        total_weight = weight_map.get(node_id, 0)
        risk_score = float(props.get("risk_score", 0))
        age = float(props.get("age", 35))

        # Node type as numeric
        node_type = node.get("type", "Person")
        type_val = 1.0 if node_type == "Person" else 0.0

        features = [
            degree,
            total_weight,
            risk_score / 100.0,
            age / 65.0,
            type_val,
            degree * risk_score / 100.0,  # interaction feature
        ]

        node_ids.append(node_id)
        feature_matrix.append(features)

    X = np.array(feature_matrix)

    # Fit Isolation Forest
    clf = IsolationForest(
        contamination=contamination,
        random_state=42,
        n_estimators=100,
    )
    predictions = clf.fit_predict(X)
    scores = clf.score_samples(X)

    # Collect anomalies
    anomalies = []
    for i, (node_id, pred, score) in enumerate(zip(node_ids, predictions, scores)):
        if pred == -1:  # -1 = anomaly
            node = nodes[i]
            props = node.get("properties", {})
            name = node.get("label", node_id)

            # Determine anomaly reason
            degree = degree_map.get(node_id, 0)
            risk = float(props.get("risk_score", 0))
            reasons = []

            if degree == 0:
                reasons.append("Isolated node with no known connections")
            elif degree >= 4:
                reasons.append(f"Unusually high connectivity ({degree} direct links)")

            if risk >= 85:
                reasons.append(f"Exceptionally high risk score ({risk}/100)")
            elif risk <= 20 and degree >= 2:
                reasons.append(f"Low risk score ({risk}/100) despite multiple connections")

            weight = weight_map.get(node_id, 0)
            if degree > 0 and weight / degree > 0.9:
                reasons.append("Unusually strong average relationship weights")

            if not reasons:
                reasons.append("Unusual combination of network features detected")

            anomalies.append({
                "node_id": node_id,
                "name": name,
                "type": node.get("type", "Unknown"),
                "anomaly_score": round(float(-score), 4),  # Higher = more anomalous
                "risk_score": risk,
                "degree": degree,
                "reasons": reasons,
                "alert_level": "CRITICAL" if -score > 0.6 else ("HIGH" if -score > 0.4 else "ELEVATED"),
                "recommendation": (
                    f"Anomalous activity pattern detected for {name}. "
                    f"{'Immediate investigation recommended.' if -score > 0.5 else 'Flag for periodic review.'}"
                )
            })

    anomalies.sort(key=lambda x: x["anomaly_score"], reverse=True)
    return anomalies


def detect_network_changes(
    old_nodes: list[dict],
    old_edges: list[dict],
    new_nodes: list[dict],
    new_edges: list[dict],
) -> dict:
    """
    Detect significant changes between two graph snapshots.
    Useful after FIR ingestion to flag what changed.
    """
    old_node_ids = {n.get("id") for n in old_nodes}
    new_node_ids = {n.get("id") for n in new_nodes}

    old_edge_pairs = {(e.get("source"), e.get("target")) for e in old_edges}
    new_edge_pairs = {(e.get("source"), e.get("target")) for e in new_edges}

    added_nodes = new_node_ids - old_node_ids
    removed_nodes = old_node_ids - new_node_ids
    added_edges = new_edge_pairs - old_edge_pairs
    removed_edges = old_edge_pairs - new_edge_pairs

    # Find nodes whose risk scores changed significantly
    old_risk = {}
    for n in old_nodes:
        old_risk[n.get("id")] = float(n.get("properties", {}).get("risk_score", 0))

    risk_changes = []
    for n in new_nodes:
        nid = n.get("id")
        new_risk = float(n.get("properties", {}).get("risk_score", 0))
        if nid in old_risk:
            delta = new_risk - old_risk[nid]
            if abs(delta) >= 10:
                risk_changes.append({
                    "node_id": nid,
                    "name": n.get("label", nid),
                    "old_risk": old_risk[nid],
                    "new_risk": new_risk,
                    "delta": round(delta, 1),
                    "direction": "INCREASED" if delta > 0 else "DECREASED"
                })

    return {
        "added_nodes_count": len(added_nodes),
        "removed_nodes_count": len(removed_nodes),
        "added_edges_count": len(added_edges),
        "removed_edges_count": len(removed_edges),
        "added_node_ids": list(added_nodes),
        "added_edge_pairs": [{"source": s, "target": t} for s, t in added_edges],
        "risk_score_changes": sorted(risk_changes, key=lambda x: abs(x["delta"]), reverse=True),
        "is_significant": len(added_nodes) > 0 or len(risk_changes) > 0 or len(added_edges) > 2,
    }
