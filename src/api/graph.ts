import apiClient from './client';
import { GraphResponse, AnalyzeResponse, SuspectNodeDetails, ApiNode } from '../types/graph';

/**
 * GET /api/graph
 * Fetches the complete criminal network graph from backend.
 */
export async function fetchGraph(): Promise<GraphResponse> {
  const response = await apiClient.get<GraphResponse>('/api/graph');
  const data = response.data;

  // Fallback normalization in case backend wraps response in data.graph
  const rawNodes = (data as any).graph?.nodes || data.nodes || [];
  const rawEdges = (data as any).graph?.edges || data.edges || [];

  const nodes: ApiNode[] = rawNodes.map((n: any, idx: number) => ({
    id: String(n.id || `node-${idx}`),
    type: n.type || n.entity_type || 'Person',
    label: n.label || n.name || n.properties?.name || String(n.id),
    properties: n.properties || {},
    community_id: n.community_id ?? n.properties?.community_id ?? n.community,
    is_important: Boolean(n.is_important ?? n.properties?.is_important ?? n.important),
    riskScore: n.riskScore ?? n.properties?.riskScore ?? n.properties?.risk_score ?? n.risk_score ?? 80,
    degreeCentrality: n.degreeCentrality ?? n.properties?.degreeCentrality ?? n.properties?.degree_centrality ?? n.degree_centrality ?? 0,
    betweennessCentrality: n.betweennessCentrality ?? n.properties?.betweennessCentrality ?? n.properties?.betweenness_centrality ?? n.betweenness_centrality ?? 0,
  }));

  const edges = rawEdges.map((e: any, idx: number) => ({
    id: e.id || `edge-${idx}`,
    source: String(e.source || e.from),
    target: String(e.target || e.to),
    relation: e.relation || e.label || e.type || e.relationship_type || 'connected_to',
    weight: typeof e.weight === 'number' ? e.weight : typeof e.strength === 'number' ? e.strength : 1.0,
    reason: e.reason || e.details || e.description || 'Associated in intelligence network',
  }));

  return { nodes, edges };
}

/**
 * POST /api/graph/analyze
 * Runs backend graph algorithms (community detection, centrality, risk scoring).
 */
export async function analyzeGraph(): Promise<AnalyzeResponse> {
  const response = await apiClient.post<AnalyzeResponse>('/api/graph/analyze');
  return response.data;
}

/**
 * GET /api/graph/node/{node_id}
 * Fetches detailed intelligence profile for a specific node (Person or Case).
 */
export async function fetchNodeDetails(nodeId: string): Promise<SuspectNodeDetails> {
  const response = await apiClient.get<any>(`/api/graph/node/${encodeURIComponent(nodeId)}`);
  const d = response.data;

  const props = d.properties || {};

  // Handle connectedCases whether array or count
  const rawCases = d.connectedCases ?? d.connected_cases ?? props.connectedCases ?? props.connected_cases;
  const connectedCases = Array.isArray(rawCases) 
    ? rawCases 
    : typeof rawCases === 'number' 
      ? [`${rawCases} linked case(s)`] 
      : [];

  // Handle knownAssociates whether array or count
  const rawAssociates = d.knownAssociates ?? d.known_associates ?? props.knownAssociates ?? props.known_associates;
  const knownAssociates = Array.isArray(rawAssociates)
    ? rawAssociates
    : typeof rawAssociates === 'number'
      ? [`${rawAssociates} confirmed associate(s)`]
      : [];

  return {
    id: String(d.suspect_id || d.id || nodeId),
    name: d.name || props.name || d.label || `Node ${nodeId}`,
    riskScore: d.riskScore ?? d.risk_score ?? props.riskScore ?? props.risk_score ?? 85,
    riskTier: d.riskTier ?? d.risk_tier ?? props.riskTier ?? props.risk_tier,
    degreeCentrality: d.degreeCentrality ?? d.degree_centrality ?? props.degreeCentrality ?? props.degree_centrality ?? 0.75,
    betweennessCentrality: d.betweennessCentrality ?? d.betweenness_centrality ?? props.betweennessCentrality ?? props.betweenness_centrality ?? 0.82,
    connectedCases,
    knownAssociates,
    aiSummary: d.aiSummary || d.ai_summary || d.aiExplanation || props.aiSummary || props.ai_summary || 'No AI summary available for this node.',
    gang: d.gang || props.gang || d.community || props.community || 'Syndicate Member',
    alias: d.alias || props.alias || (d.name && d.name.includes('"') ? d.name.split('"')[1] : 'N/A'),
    community_id: d.community_id ?? props.community_id ?? (d.community ? String(d.community) : undefined),
    keyRiskDrivers: d.keyRiskDrivers ?? d.key_risk_drivers ?? props.keyRiskDrivers ?? props.key_risk_drivers ?? [],
    shapExplanation: d.shapExplanation ?? d.shap_explanation ?? props.shapExplanation ?? props.shap_explanation,
  };
}

