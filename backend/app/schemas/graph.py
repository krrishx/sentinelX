from typing import Any, Optional
from pydantic import BaseModel, Field


class GraphNode(BaseModel):
    id: str
    type: str = "Person"
    label: str
    properties: dict[str, Any] = Field(default_factory=dict)


class GraphEdge(BaseModel):
    source: str
    target: str
    relation: str = "connected_to"
    weight: float = 1.0
    reason: Optional[str] = None


class GraphResponse(BaseModel):
    nodes: list[GraphNode]
    edges: list[GraphEdge]


class GraphAnalysisRequest(BaseModel):
    nodes: list[GraphNode] = Field(default_factory=list)
    edges: list[GraphEdge] = Field(default_factory=list)


class ImportantNode(BaseModel):
    id: str
    name: str
    risk_score: float
    degree_centrality: float
    betweenness_centrality: float
    community: Optional[str] = None


class Community(BaseModel):
    community_id: str
    members: list[str]


class GraphAnalysisResponse(BaseModel):
    important_nodes: list[ImportantNode]
    communities: list[Community]


class NodeDetailsResponse(BaseModel):
    suspect_id: str
    name: str
    risk_score: float
    degree_centrality: float
    betweenness_centrality: float
    connected_cases: int
    known_associates: int
    ai_summary: str