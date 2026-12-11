"""
Dedicated NetworkX Graph Service for SentinelX
Builds graph from extracted FIR entities/relationships or database tables.
Calculates topological centralities, modularity communities, and exports Cytoscape JSON.
"""
import logging
from typing import Dict, List, Any, Optional
import networkx as nx

logger = logging.getLogger("sentinelx.graph.service")


def build_networkx_graph_from_extracted_data(
    entities: List[Dict[str, Any]],
    relationships: List[Dict[str, Any]]
) -> nx.Graph:
    """
    Builds a NetworkX graph from extracted FIR entities and relationships.
    Preserves all node attributes and edge evidence provenance.
    """
    G = nx.Graph()

    # Add entity nodes
    for ent in entities:
        G.add_node(
            ent["id"],
            label=ent["name"],
            entity_type=ent.get("type", "PERSON").lower(),
            aliases=ent.get("aliases", []),
            mentions=ent.get("mentions_count", 1),
            attributes=ent.get("attributes", {})
        )

    # Add relationship edges
    for idx, rel in enumerate(relationships, 1):
        src = rel["source"]
        tgt = rel["target"]
        if src in G and tgt in G:
            G.add_edge(
                src,
                tgt,
                id=f"e_{src}_{tgt}_{idx}",
                relationship_type=rel.get("type", "OPERATES_WITH"),
                confidence=rel.get("confidence", 0.85),
                evidence=rel.get("evidence", ""),
                weight=rel.get("confidence", 0.85)
            )

    return G


def compute_graph_analytics(G: nx.Graph) -> Dict[str, Any]:
    """
    Calculates standard topological metrics:
    - Degree & Centrality
    - Betweenness Centrality
    - Closeness Centrality
    - PageRank
    - Eigenvector Centrality
    - Modularity Communities (Louvain / Greedy Modularity)
    """
    n_nodes = G.number_of_nodes()
    if n_nodes == 0:
        return {
            "degree_centrality": {},
            "betweenness_centrality": {},
            "closeness_centrality": {},
            "eigenvector_centrality": {},
            "pagerank": {},
            "communities": {},
            "density": 0.0
        }

    # Centralities
    degree_cent = nx.degree_centrality(G)
    betweenness_cent = nx.betweenness_centrality(G, weight="weight") if n_nodes > 1 else {n: 0.0 for n in G}
    closeness_cent = nx.closeness_centrality(G) if n_nodes > 1 else {n: 0.0 for n in G}

    try:
        pagerank_scores = nx.pagerank(G, weight="weight")
    except Exception:
        pagerank_scores = {n: 1.0 / n_nodes for n in G}

    try:
        eigen_cent = nx.eigenvector_centrality_numpy(G) if n_nodes > 2 else {n: 0.0 for n in G}
    except Exception:
        eigen_cent = {n: 0.0 for n in G}

    # Community Detection
    community_map = {}
    if n_nodes >= 2 and G.number_of_edges() > 0:
        try:
            communities = list(nx.community.greedy_modularity_communities(G))
            for idx, comm in enumerate(communities, 1):
                comm_id = f"G{idx:03d}"
                for node_id in comm:
                    community_map[node_id] = comm_id
        except Exception as e:
            logger.warning(f"Community detection fallback: {e}")
            community_map = {n: "G001" for n in G}
    else:
        community_map = {n: "G001" for n in G}

    density = float(nx.density(G))

    return {
        "degree_centrality": degree_cent,
        "betweenness_centrality": betweenness_cent,
        "closeness_centrality": closeness_cent,
        "eigenvector_centrality": eigen_cent,
        "pagerank": pagerank_scores,
        "communities": community_map,
        "density": round(density, 4)
    }


def serialize_to_cytoscape_json(
    G: nx.Graph,
    analytics: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """
    Transforms NetworkX graph and computed metrics into a frontend Cytoscape.js compatible JSON payload.
    """
    if analytics is None:
        analytics = compute_graph_analytics(G)

    deg_cent = analytics.get("degree_centrality", {})
    bet_cent = analytics.get("betweenness_centrality", {})
    cls_cent = analytics.get("closeness_centrality", {})
    eig_cent = analytics.get("eigenvector_centrality", {})
    pr_scores = analytics.get("pagerank", {})
    comm_map = analytics.get("communities", {})

    nodes = []
    for node_id, data in G.nodes(data=True):
        deg = G.degree(node_id)
        nodes.append({
            "id": node_id,
            "label": data.get("label", node_id),
            "type": data.get("entity_type", "person"),
            "aliases": data.get("aliases", []),
            "mentions": data.get("mentions", 1),
            "degree": deg,
            "degree_centrality": round(float(deg_cent.get(node_id, 0.0)), 4),
            "betweenness": round(float(bet_cent.get(node_id, 0.0)), 4),
            "closeness": round(float(cls_cent.get(node_id, 0.0)), 4),
            "eigenvector": round(float(eig_cent.get(node_id, 0.0)), 4),
            "pagerank": round(float(pr_scores.get(node_id, 0.0)), 4),
            "community_id": comm_map.get(node_id, "G001")
        })

    edges = []
    for u, v, data in G.edges(data=True):
        edges.append({
            "id": data.get("id", f"e_{u}_{v}"),
            "source": u,
            "target": v,
            "type": data.get("relationship_type", "OPERATES_WITH"),
            "relationship_type": data.get("relationship_type", "OPERATES_WITH"),
            "confidence": round(float(data.get("confidence", 0.85)), 2),
            "evidence": data.get("evidence", ""),
            "weight": round(float(data.get("weight", 1.0)), 2)
        })

    return {
        "nodes": nodes,
        "edges": edges,
        "analytics_summary": {
            "total_nodes": len(nodes),
            "total_edges": len(edges),
            "communities_count": len(set(comm_map.values())),
            "density": analytics.get("density", 0.0)
        }
    }
