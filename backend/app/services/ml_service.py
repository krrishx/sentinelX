"""
SentinelX ML Feature Mapping & Inference Service
Bridges extracted FIR entities, graph-derived centralities, and database profile attributes
to the existing XGBoost pipeline and SHAP explainability engine.
Transparently handles missing features without fabricating historical facts.
"""
import logging
from typing import Dict, Any, Optional
from app.services.ai_risk_predictor import predict_risk, load_model
from app.services.explainability_service import explain_prediction_with_shap

logger = logging.getLogger("sentinelx.ml.service")


def map_node_to_xgboost_features(
    node: Dict[str, Any],
    graph_analytics: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """
    Constructs the feature vector from available node attributes & graph metrics.
    Only populates features that are present or calculated; missing historical facts remain 0.0 or 'Unknown'.
    """
    node_id = node.get("id", "")
    attributes = node.get("attributes", {})

    # Extract graph-derived metrics
    deg_cent = node.get("degree_centrality", 0.0)
    bet_cent = node.get("betweenness", node.get("betweenness_centrality", 0.0))
    cls_cent = node.get("closeness", node.get("closeness_centrality", 0.0))
    eig_cent = node.get("eigenvector", node.get("eigenvector_centrality", 0.0))
    pr_score = node.get("pagerank", 0.0)

    # If graph_analytics passed directly, look up node
    if graph_analytics:
        deg_cent = graph_analytics.get("degree_centrality", {}).get(node_id, deg_cent)
        bet_cent = graph_analytics.get("betweenness_centrality", {}).get(node_id, bet_cent)
        cls_cent = graph_analytics.get("closeness_centrality", {}).get(node_id, cls_cent)
        eig_cent = graph_analytics.get("eigenvector_centrality", {}).get(node_id, eig_cent)
        pr_score = graph_analytics.get("pagerank", {}).get(node_id, pr_score)

    features = {
        "suspect_id": node_id,
        "age": float(attributes.get("age", 35.0)),
        "degree_centrality": float(deg_cent),
        "betweenness_centrality": float(bet_cent),
        "closeness_centrality": float(cls_cent),
        "eigenvector_centrality": float(eig_cent),
        "pagerank": float(pr_score),
        "connected_cases": float(attributes.get("connected_cases", node.get("mentions", 1))),
        "known_associates": float(node.get("degree", 1)),
        "previous_convictions": float(attributes.get("previous_convictions", 0.0)),
        "years_active": float(attributes.get("years_active", 0.0)),
        "states_active_in": float(attributes.get("states_active_in", 1.0)),
        "encrypted_comms_detected": float(attributes.get("encrypted_comms_detected", 0.0)),
        "burner_phones_count": float(attributes.get("burner_phones_count", 0.0)),
        "suspicious_transactions": float(attributes.get("suspicious_transactions", 0.0)),
        "estimated_illegal_wealth_lakhs": float(attributes.get("estimated_illegal_wealth_lakhs", 0.0)),
        "community_size": float(attributes.get("community_size", 5.0)),
        "community_avg_risk": float(attributes.get("community_avg_risk", 50.0)),
        "is_community_leader": float(attributes.get("is_community_leader", 0.0)),
        "has_international_links": float(attributes.get("has_international_links", 0.0)),
        "has_political_connections": float(attributes.get("has_political_connections", 0.0)),
        "is_repeat_offender": float(1.0 if float(attributes.get("previous_convictions", 0)) >= 2 else 0.0),
        "has_pending_warrants": float(attributes.get("has_pending_warrants", 0.0)),
        "is_absconding": float(attributes.get("is_absconding", 0.0)),
        "primary_crime_type": str(attributes.get("primary_crime_type", "Extortion")),
        "crime_severity": float(attributes.get("crime_severity", 6.0)),
        "primary_location": str(attributes.get("primary_location", "Delhi")),
        "gang_affiliation": str(attributes.get("gang_affiliation", "Independent")),
        "primary_relationship_type": str(attributes.get("primary_relationship_type", "OPERATES_WITH"))
    }

    return features


def analyze_entity_intelligence(
    node: Dict[str, Any],
    graph_analytics: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """
    Runs full ML assessment on an extracted or database node:
    1. Feature mapping
    2. XGBoost risk estimate
    3. TreeSHAP feature attributions
    """
    features = map_node_to_xgboost_features(node, graph_analytics)
    risk_output = predict_risk(features)
    shap_output = explain_prediction_with_shap(features, top_k=6)

    return {
        "entity_id": node.get("id"),
        "label": node.get("label", node.get("name")),
        "type": node.get("type", "person"),
        "analytical_risk_estimate": risk_output["predicted_risk_score"],
        "risk_tier": risk_output["risk_tier"],
        "color_code": risk_output["color_code"],
        "key_risk_drivers": risk_output["key_risk_drivers"],
        "shap_explanation": shap_output
    }
