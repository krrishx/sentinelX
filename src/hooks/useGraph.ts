import { useState, useMemo, useCallback } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { fetchGraph, analyzeGraph } from '../api/graph';
import { fetchFirGraph, fetchConnectedFirGraph } from '../api/fir';
import {
  ApiNode,
  ApiEdge,
  SuspectNodeDetails,
  AnalyzeResponse,
  GraphViewMode,
  EntityResolutionMatch,
  ResolutionSummary
} from '../types/graph';

// Community color palette for criminal communities
const COMMUNITY_PALETTE = [
  '#7C3AED', // Purple
  '#0284C7', // Blue
  '#059669', // Emerald
  '#D97706', // Amber
  '#E11D48', // Rose
  '#0891B2', // Cyan
  '#4F46E5', // Indigo
  '#9333EA', // Violet
];

export function useGraph(
  documentId?: string | null,
  initialMode: GraphViewMode = 'fir'
) {
  const [viewMode, setViewMode] = useState<GraphViewMode>(documentId ? initialMode : 'global');
  const [historicalDepth, setHistoricalDepth] = useState<number>(1);
  const [analyticsResult, setAnalyticsResult] = useState<AnalyzeResponse | null>(null);

  // TanStack Query for:
  // 1. FIR Mode: GET /api/fir/{documentId}/graph
  // 2. Connected Mode: GET /api/fir/{documentId}/connected-graph?depth={depth}
  // 3. Global Mode: GET /api/graph
  const effectiveMode = documentId ? viewMode : 'global';

  const {
    data: rawGraphData,
    isLoading: isGraphLoading,
    isError: isGraphError,
    error: graphError,
    refetch,
  } = useQuery({
    queryKey: ['graph', documentId || 'global', effectiveMode, historicalDepth],
    queryFn: async () => {
      if (documentId) {
        if (effectiveMode === 'connected') {
          return await fetchConnectedFirGraph(documentId, historicalDepth);
        } else if (effectiveMode === 'fir') {
          return await fetchFirGraph(documentId);
        }
      }
      return await fetchGraph();
    },
  });

  // Mutation for POST /api/graph/analyze
  const analyzeMutation = useMutation({
    mutationFn: analyzeGraph,
    onSuccess: (data) => {
      setAnalyticsResult(data);
    },
  });

  // Extract resolutions & summary if in connected mode
  const resolutionSummary: ResolutionSummary | undefined = (rawGraphData as any)?.resolution_summary;
  const resolutions: EntityResolutionMatch[] = (rawGraphData as any)?.resolutions || [];

  // Normalize nodes and edges from either GraphResponse, FirUploadApiResponse, or ConnectedGraphResponse
  const { normalizedNodes, normalizedEdges } = useMemo(() => {
    if (!rawGraphData) {
      return { normalizedNodes: [] as ApiNode[], normalizedEdges: [] as ApiEdge[] };
    }

    const rawNodes: any[] = (rawGraphData as any).graph?.nodes || (rawGraphData as any).nodes || [];
    const rawEdges: any[] = (rawGraphData as any).graph?.edges || (rawGraphData as any).edges || [];

    const nodes: ApiNode[] = rawNodes.map((n: any, idx: number) => {
      const riskScore = n.riskScore ?? n.risk_score ?? n.properties?.risk_score ?? n.properties?.riskScore ?? 50.0;
      const degCent = n.degreeCentrality ?? n.degree_centrality ?? n.properties?.degree_centrality ?? n.properties?.degreeCentrality ?? 0.0;
      const betCent = n.betweennessCentrality ?? n.betweenness ?? n.betweenness_centrality ?? n.properties?.betweenness_centrality ?? 0.0;
      const commId = n.community_id ?? n.community ?? n.properties?.community_id ?? n.properties?.community ?? 'G001';

      const isCurrentFir = Boolean(n.is_current_fir ?? (effectiveMode === 'fir'));
      const isHistorical = Boolean(n.is_historical ?? (effectiveMode === 'global'));
      const provenance = n.provenance || (isCurrentFir ? 'current_fir' : isHistorical ? 'historical_database' : 'current_fir');

      return {
        id: String(n.id || `node-${idx}`),
        type: n.type || n.entity_type || 'person',
        label: n.label || n.name || n.properties?.name || String(n.id),
        properties: {
          ...(n.properties || {}),
          name: n.label || n.name,
          riskScore,
          risk_score: riskScore,
          riskTier: n.risk_tier || n.properties?.risk_tier,
          degreeCentrality: degCent,
          betweennessCentrality: betCent,
          community_id: commId,
          aliases: n.aliases || n.properties?.aliases || [],
          keyRiskDrivers: n.key_risk_drivers || n.properties?.key_risk_drivers || [],
          shapExplanation: n.shap_explanation || n.properties?.shap_explanation,
          provenance,
          is_current_fir: isCurrentFir,
          is_historical: isHistorical,
          match_status: n.match_status,
          historical_match: n.historical_match,
          crime_type: n.crime_type || n.properties?.crime_type,
          case_date: n.case_date || n.properties?.date,
          location: n.location || n.properties?.location,
          address: n.address || n.properties?.address,
          age: n.age || n.properties?.age,
        },
        community_id: commId,
        is_important: Boolean(n.is_important ?? (riskScore >= 70)),
        riskScore,
        degreeCentrality: degCent,
        betweennessCentrality: betCent,
        provenance,
        is_current_fir: isCurrentFir,
        is_historical: isHistorical,
        match_status: n.match_status,
        historical_match: n.historical_match,
        crime_type: n.crime_type || n.properties?.crime_type,
        case_date: n.case_date || n.properties?.date,
        location: n.location || n.properties?.location,
        address: n.address || n.properties?.address,
        age: n.age || n.properties?.age,
      };
    });

    const edges: ApiEdge[] = rawEdges.map((e: any, idx: number) => {
      const isBridge = Boolean(e.is_bridge ?? (e.relationship_type === 'HISTORICAL_LINK' || e.type === 'HISTORICAL_LINK'));
      const isHistorical = Boolean(e.is_historical ?? (effectiveMode === 'global'));
      const provenance = e.provenance || (isBridge ? 'entity_resolution' : isHistorical ? 'historical_database' : 'current_fir');

      return {
        id: e.id || `edge-${idx}`,
        source: String(e.source || e.from),
        target: String(e.target || e.to),
        relation: e.relation || e.type || e.relationship_type || 'connected_to',
        weight: typeof e.confidence === 'number' ? e.confidence : typeof e.weight === 'number' ? e.weight : 0.85,
        reason: e.evidence || e.reason || e.details || 'Associated in intelligence network',
        provenance,
        is_historical: isHistorical,
        is_bridge: isBridge,
        match_status: e.match_status,
        matched_by: e.matched_by || [],
      };
    });

    return { normalizedNodes: nodes, normalizedEdges: edges };
  }, [rawGraphData, effectiveMode]);

  // Merge analytics into existing nodes without refetching
  const { mergedNodes, topRiskSuspects, communityColorMap, highlightedNodeIds } = useMemo(() => {
    if (normalizedNodes.length === 0) {
      return {
        mergedNodes: [],
        topRiskSuspects: [],
        communityColorMap: {} as Record<string, string>,
        highlightedNodeIds: new Set<string>(),
      };
    }

    let nodes = [...normalizedNodes];
    const highlightedNodeIds = new Set<string>();
    const communityColorMap: Record<string, string> = {};
    let topRiskSuspects: SuspectNodeDetails[] = [];

    // Track unique communities to assign color palette
    const communitySet = new Set<string>();
    nodes.forEach((n) => {
      if (n.community_id !== undefined && n.community_id !== null) {
        communitySet.add(String(n.community_id));
      }
    });

    if (analyticsResult) {
      // 1. Process top risk suspects / important nodes from POST /api/graph/analyze
      const rawImportant = analyticsResult.top_risk_suspects || analyticsResult.important_nodes || [];
      rawImportant.forEach((item: any) => {
        if (typeof item === 'string') {
          highlightedNodeIds.add(item);
        } else if (item && typeof item === 'object') {
          if (item.id) highlightedNodeIds.add(String(item.id));
          topRiskSuspects.push({
            id: String(item.id),
            name: item.name || item.label || item.properties?.name || `Suspect ${item.id}`,
            riskScore: item.riskScore ?? item.risk_score ?? item.properties?.riskScore ?? 85,
            riskTier: item.riskTier || item.risk_tier,
            degreeCentrality: item.degreeCentrality ?? item.degree_centrality ?? item.properties?.degreeCentrality ?? 0.7,
            betweennessCentrality: item.betweennessCentrality ?? item.betweenness_centrality ?? item.properties?.betweennessCentrality ?? 0.8,
            connectedCases: item.connectedCases || item.connected_cases || item.properties?.connectedCases || [],
            knownAssociates: item.knownAssociates || item.known_associates || item.properties?.knownAssociates || [],
            aiSummary: item.aiSummary || item.ai_summary || item.properties?.aiSummary || 'High centrality suspect identified by backend analysis.',
            gang: item.gang || item.community || item.properties?.gang || 'Syndicate',
            alias: item.alias || item.properties?.alias || 'N/A',
            community_id: item.community_id ?? item.properties?.community_id,
            keyRiskDrivers: item.keyRiskDrivers || item.key_risk_drivers,
            shapExplanation: item.shapExplanation || item.shap_explanation,
            provenance: item.provenance,
            is_current_fir: item.is_current_fir,
            is_historical: item.is_historical,
            match_status: item.match_status,
            historical_match: item.historical_match,
          });
        }
      });

      // 2. Map node updates from analysis
      const updatedNodesMap = new Map<string, any>();
      if (Array.isArray(analyticsResult.nodes)) {
        analyticsResult.nodes.forEach((n: any) => {
          if (n && n.id) updatedNodesMap.set(String(n.id), n);
        });
      }

      nodes = nodes.map((node) => {
        const updated = updatedNodesMap.get(node.id) || {};
        const commId = updated.community_id ?? updated.community ?? node.community_id ?? node.properties?.community_id;
        const isImportant = highlightedNodeIds.has(node.id) || updated.is_important || updated.important || node.is_important;

        if (commId !== undefined && commId !== null) {
          communitySet.add(String(commId));
        }

        return {
          ...node,
          community_id: commId !== undefined && commId !== null ? String(commId) : undefined,
          is_important: Boolean(isImportant),
          riskScore: updated.riskScore ?? updated.risk_score ?? node.riskScore,
          degreeCentrality: updated.degreeCentrality ?? updated.degree_centrality ?? node.degreeCentrality,
          betweennessCentrality: updated.betweennessCentrality ?? updated.betweenness_centrality ?? node.betweennessCentrality,
        };
      });
    }

    // Assign colors to unique community IDs
    Array.from(communitySet).forEach((cid, index) => {
      communityColorMap[cid] = COMMUNITY_PALETTE[index % COMMUNITY_PALETTE.length];
    });

    // Derive top risk suspects if not populated directly from POST /analyze
    if (topRiskSuspects.length === 0) {
      topRiskSuspects = nodes
        .filter((n) => {
          const t = (n.type || '').toLowerCase();
          return t.includes('person') || t.includes('criminal');
        })
        .map((n) => {
          if (n.is_important) {
            highlightedNodeIds.add(n.id);
          }
          return {
            id: n.id,
            name: n.label || n.properties?.name || n.id,
            riskScore: n.riskScore || 50,
            riskTier: n.properties?.riskTier,
            degreeCentrality: n.degreeCentrality || 0.0,
            betweennessCentrality: n.betweennessCentrality || 0.0,
            connectedCases: n.properties?.connectedCases || n.properties?.connected_cases || [],
            knownAssociates: n.properties?.knownAssociates || n.properties?.known_associates || [],
            aiSummary: n.properties?.aiSummary || n.properties?.ai_summary || `${n.label} intelligence profile.`,
            gang: n.properties?.gang || (n.community_id ? `Community ${n.community_id}` : 'Independent'),
            alias: (n.properties?.aliases && n.properties.aliases[0]) || n.properties?.alias || 'None',
            community_id: n.community_id,
            keyRiskDrivers: n.properties?.keyRiskDrivers,
            shapExplanation: n.properties?.shapExplanation,
            provenance: n.provenance,
            is_current_fir: n.is_current_fir,
            is_historical: n.is_historical,
            match_status: n.match_status,
            historical_match: n.historical_match,
            crime_type: n.crime_type,
            case_date: n.case_date,
            location: n.location,
            address: n.address,
            age: n.age,
          };
        })
        .sort((a, b) => b.riskScore - a.riskScore);
    }

    return {
      mergedNodes: nodes,
      topRiskSuspects,
      communityColorMap,
      highlightedNodeIds,
    };
  }, [normalizedNodes, analyticsResult]);

  const edges: ApiEdge[] = normalizedEdges;
  const isEmpty = !isGraphLoading && !isGraphError && mergedNodes.length === 0;

  const handleAnalyze = useCallback(() => {
    analyzeMutation.mutate();
  }, [analyzeMutation]);

  return {
    nodes: mergedNodes,
    edges,
    viewMode: effectiveMode,
    setViewMode,
    historicalDepth,
    setHistoricalDepth,
    resolutionSummary,
    resolutions,
    topRiskSuspects,
    communityColorMap,
    highlightedNodeIds,
    isLoading: isGraphLoading,
    isError: isGraphError,
    error: graphError,
    isEmpty,
    isAnalyzing: analyzeMutation.isPending,
    analyzeError: analyzeMutation.error,
    isAnalyzed: Boolean(analyticsResult || documentId),
    analyzeNetwork: handleAnalyze,
    refetch,
  };
}
