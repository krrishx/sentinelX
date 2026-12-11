import React, { useEffect, useRef, useState, useCallback } from 'react';
import cytoscape, { Core, EventObject, NodeSingular, EdgeSingular } from 'cytoscape';
// @ts-ignore
import fcose from 'cytoscape-fcose';
import { 
  Search, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Sparkles, 
  RefreshCw, 
  AlertCircle, 
  ShieldAlert, 
  Layers,
  Eye,
  ChevronRight,
  Compass,
  Link2,
  FileText,
  Database,
  Network
} from 'lucide-react';
import { useGraph } from '../hooks/useGraph';
import { useNodeDetails } from '../hooks/useNodeDetails';
import { SuspectDrawer } from './SuspectDrawer';

// Safely register fcose layout plugin
try {
  cytoscape.use(fcose);
} catch (e) {
  // Already registered or initialized
}

// Canonical category color palette
const NODE_TYPE_COLORS: Record<string, string> = {
  person: '#DC2626',
  criminal: '#DC2626',
  case: '#0284C7',
  location: '#059669',
  vehicle: '#D97706',
  gang: '#7C3AED',
  phone: '#0891B2',
};

const CATEGORY_META: Record<string, { label: string; color: string }> = {
  person: { label: 'Person', color: '#DC2626' },
  case: { label: 'Case / FIR', color: '#0284C7' },
  location: { label: 'Location', color: '#059669' },
  vehicle: { label: 'Vehicle', color: '#D97706' },
  gang: { label: 'Gang / Org', color: '#7C3AED' },
};

/**
 * Shortens relationship type string for hover/interaction pills
 */
function formatDisplayRelation(rel: string): string {
  if (!rel) return 'CONNECTED';
  const clean = rel.toUpperCase().replace(/[\-_]/g, ' ').trim();
  if (clean.includes('HISTORICAL')) return 'HISTORICAL LINK';
  if (clean.includes('COMMUNICAT')) return 'COMMUNICATED';
  if (clean.includes('TRANSFER') || clean.includes('PAID') || clean.includes('HAWALA')) return 'TRANSFERRED MONEY';
  if (clean.includes('MEMBER') || clean.includes('ROLE') || clean.includes('OPERATIVE')) return 'MEMBER OF';
  if (clean.includes('LOCAT') || clean.includes('MET') || clean.includes('NEAR') || clean.includes('SEEN AT')) return 'LOCATED AT';
  if (clean.includes('WEAPON') || clean.includes('ARMS') || clean.includes('SUPPLI')) return 'SUPPLIES WEAPONS';
  if (clean.includes('ASSOCIAT') || clean.includes('INTRODUC') || clean.includes('COORDINAT')) return 'ASSOCIATED';
  if (clean.includes('INVOLV') || clean.includes('ACCUSED') || clean.includes('NAMED')) return 'INVOLVED IN';
  if (clean.includes('OWN') || clean.includes('OPERAT') || clean.includes('VEHICLE') || clean.includes('DRIV')) return 'OWNS';
  if (clean.length > 18) return clean.slice(0, 16) + '…';
  return clean;
}

interface NetworkGraphProps {
  activeFirDocumentId?: string | null;
  activeFirDocumentName?: string | null;
  onClearFirDocument?: () => void;
}

export const NetworkGraph: React.FC<NetworkGraphProps> = ({
  activeFirDocumentId,
  activeFirDocumentName,
  onClearFirDocument,
}) => {
  // FastAPI Graph Hook with 3 modes and historical depth support
  const {
    nodes,
    edges,
    viewMode,
    setViewMode,
    historicalDepth,
    setHistoricalDepth,
    resolutionSummary,
    resolutions,
    topRiskSuspects,
    communityColorMap,
    highlightedNodeIds,
    isLoading,
    isError,
    error,
    isEmpty,
    isAnalyzing,
    isAnalyzed,
    analyzeNetwork,
    refetch,
  } = useGraph(activeFirDocumentId);

  const {
    selectedNodeId,
    nodeDetails,
    isLoading: isDrawerLoading,
    isError: isDrawerError,
    error: drawerError,
    selectPersonNode,
    closeDrawer,
    refetchDetails,
  } = useNodeDetails();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilters, setTypeFilters] = useState<Record<string, boolean>>({
    person: true,
    case: true,
    location: true,
    vehicle: true,
    gang: true,
    phone: true,
  });

  // Edge Tooltip state
  const [edgeTooltip, setEdgeTooltip] = useState<{
    visible: boolean;
    x: number;
    y: number;
    relation: string;
    displayRelation: string;
    reason: string;
    evidence?: string;
    confidence?: number;
    weight: number;
    sourceName: string;
    targetName: string;
    provenance?: string;
    isBridge?: boolean;
    isHistorical?: boolean;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const selectedNodeIdRef = useRef<string | null>(null);

  useEffect(() => {
    selectedNodeIdRef.current = selectedNodeId;
  }, [selectedNodeId]);

  // Normalize type helper
  const getNormalizedType = useCallback((rawType: string): string => {
    const t = (rawType || '').toLowerCase();
    if (t.includes('person') || t.includes('criminal')) return 'person';
    if (t.includes('case') || t.includes('fir')) return 'case';
    if (t.includes('loc') || t.includes('place') || t.includes('road') || t.includes('market')) return 'location';
    if (t.includes('veh') || t.includes('car') || t.includes('bolero')) return 'vehicle';
    if (t.includes('gang') || t.includes('group') || t.includes('org') || t.includes('syndicate')) return 'gang';
    if (t.includes('phone') || t.includes('mobile')) return 'phone';
    return 'person';
  }, []);

  // Compute node dimensions based on graph importance and type
  const calculateNodeDimensions = useCallback((node: any, normType: string) => {
    const bet = Number(node.betweennessCentrality ?? node.betweenness ?? node.properties?.betweennessCentrality ?? 0.0);
    const degCent = Number(node.degreeCentrality ?? node.degree_centrality ?? node.properties?.degreeCentrality ?? 0.0);
    const deg = Number(node.degree ?? node.properties?.degree ?? 1);
    const risk = Number(node.riskScore ?? node.risk_score ?? node.properties?.risk_score ?? 50) / 100;

    const centralityScore = Math.max(bet * 1.5, degCent * 1.2, (deg - 1) / 5.0);
    const importanceScore = Math.min(1.0, Math.max(0.0, centralityScore * 0.7 + risk * 0.3));

    if (normType === 'person') {
      const size = Math.round(46 + importanceScore * 22);
      return { width: size, height: size };
    }
    if (normType === 'case') {
      return { width: Math.round(54 + importanceScore * 16), height: 36 };
    }
    if (normType === 'gang') {
      const size = Math.round(48 + importanceScore * 16);
      return { width: size, height: size };
    }
    if (normType === 'location') {
      const size = Math.round(42 + importanceScore * 12);
      return { width: size, height: size };
    }
    if (normType === 'vehicle') {
      const size = Math.round(44 + importanceScore * 14);
      return { width: size, height: size };
    }
    if (normType === 'phone') {
      return { width: 38, height: 38 };
    }
    return { width: 44, height: 44 };
  }, []);

  // Build Cytoscape graph instance
  useEffect(() => {
    if (!containerRef.current || isLoading || isError || isEmpty) {
      return;
    }

    const elements: any[] = [];

    // Filter nodes
    nodes.forEach((node) => {
      const normType = getNormalizedType(node.type);
      if (!typeFilters[normType]) return;

      const dims = calculateNodeDimensions(node, normType);

      const commId = node.community_id;
      const hasCommunityColor = isAnalyzed && commId !== undefined && communityColorMap[String(commId)];
      const nodeColor = hasCommunityColor
        ? communityColorMap[String(commId)]
        : NODE_TYPE_COLORS[normType] || '#DC2626';

      const isHighlighted = highlightedNodeIds.has(node.id) || node.is_important;
      const displayLabel = node.label || (node as any).name || node.id;
      const isCurrentFir = Boolean(node.is_current_fir);
      const isHistorical = Boolean(node.is_historical);

      elements.push({
        group: 'nodes',
        data: {
          id: node.id,
          label: displayLabel,
          type: normType,
          originalType: node.type,
          color: nodeColor,
          isImportant: isHighlighted ? 'true' : 'false',
          isCurrentFir: isCurrentFir ? 'true' : 'false',
          isHistorical: isHistorical ? 'true' : 'false',
          provenance: node.provenance || (isCurrentFir ? 'current_fir' : 'historical_database'),
          matchStatus: node.match_status || '',
          communityId: commId !== undefined ? String(commId) : '',
          width: dims.width,
          height: dims.height,
          riskScore: node.riskScore || 50,
        },
      });
    });

    const activeNodeIds = new Set(elements.map((e) => e.data.id));

    // Filter edges & attach clean shortened relations
    edges.forEach((edge: any) => {
      if (activeNodeIds.has(edge.source) && activeNodeIds.has(edge.target)) {
        const rawRelation = edge.relation || edge.type || edge.relationship_type || 'Associated';
        const displayRelation = formatDisplayRelation(rawRelation);
        const sourceNode = nodes.find(n => String(n.id) === String(edge.source));
        const targetNode = nodes.find(n => String(n.id) === String(edge.target));
        const isBridge = Boolean(edge.is_bridge || rawRelation.toUpperCase().includes('HISTORICAL'));
        const isHistorical = Boolean(edge.is_historical);

        elements.push({
          group: 'edges',
          data: {
            id: edge.id || `edge-${edge.source}-${edge.target}`,
            source: edge.source,
            target: edge.target,
            relation: rawRelation,
            displayRelation: displayRelation,
            reason: edge.reason || edge.evidence || 'Extracted intelligence link',
            evidence: edge.evidence || '',
            confidence: edge.confidence || edge.weight || 0.85,
            weight: edge.weight || edge.confidence || 0.85,
            sourceName: sourceNode?.label || edge.source,
            targetName: targetNode?.label || edge.target,
            provenance: edge.provenance || (isBridge ? 'entity_resolution' : isHistorical ? 'historical_database' : 'current_fir'),
            isBridge: isBridge ? 'true' : 'false',
            isHistorical: isHistorical ? 'true' : 'false',
          },
        });
      }
    });

    // Clean up previous instance
    if (cyRef.current) {
      cyRef.current.destroy();
      cyRef.current = null;
    }

    const cy = cytoscape({
      container: containerRef.current,
      elements,
      boxSelectionEnabled: false,
      autoungrabify: false,
      style: [
        // Base Node Style
        {
          selector: 'node',
          style: {
            'width': 'data(width)',
            'height': 'data(height)',
            'label': 'data(label)',
            'background-color': 'data(color)',
            'color': '#0F172A',
            'font-family': 'Outfit, Inter, system-ui, -apple-system, sans-serif',
            'font-size': '11px',
            'font-weight': 700,
            'text-valign': 'bottom',
            'text-margin-y': 7,
            'text-wrap': 'ellipsis',
            'text-max-width': '100px',
            'text-background-color': '#FFFFFF',
            'text-background-opacity': 0.88,
            'text-background-padding': '2.5px',
            'text-background-shape': 'roundrectangle',
            'text-border-width': 1,
            'text-border-color': '#E2E8F0',
            'text-border-opacity': 0.8,
            'border-width': 2.5,
            'border-color': '#FFFFFF',
            'border-opacity': 0.95,
            'transition-property': 'background-color, border-color, border-width, opacity, width, height',
            'transition-duration': 0.2,
          },
        },
        // Entity Categorical Shapes
        {
          selector: 'node[type = "person"], node[type = "criminal"]',
          style: {
            'shape': 'ellipse',
            'background-color': '#DC2626',
          },
        },
        {
          selector: 'node[type = "case"]',
          style: {
            'shape': 'round-rectangle',
            'background-color': '#0284C7',
            'font-size': '10px',
          },
        },
        {
          selector: 'node[type = "location"]',
          style: {
            'shape': 'diamond',
            'background-color': '#059669',
            'font-size': '10.5px',
          },
        },
        {
          selector: 'node[type = "vehicle"]',
          style: {
            'shape': 'hexagon',
            'background-color': '#D97706',
            'font-size': '10px',
          },
        },
        {
          selector: 'node[type = "gang"]',
          style: {
            'shape': 'octagon',
            'background-color': '#7C3AED',
            'font-size': '11px',
          },
        },
        {
          selector: 'node[type = "phone"]',
          style: {
            'shape': 'ellipse',
            'background-color': '#0891B2',
            'font-size': '10px',
          },
        },
        // Current FIR node highlight (strong distinct SentinelX accent border)
        {
          selector: 'node[isCurrentFir = "true"]',
          style: {
            'border-width': 3.5,
            'border-color': '#E11D48',
          },
        },
        // Historical database node (subtle slate border)
        {
          selector: 'node[isHistorical = "true"]',
          style: {
            'border-width': 2.5,
            'border-color': '#3B82F6',
          },
        },
        // High Centrality / Risk Priority Ring
        {
          selector: 'node[isImportant = "true"]',
          style: {
            'border-width': 4,
            'border-color': '#991B1B',
            'font-weight': 800,
            'color': '#881337',
          },
        },
        // Hovered & Selected Node States
        {
          selector: 'node.hovered-center, node:selected',
          style: {
            'border-width': 4.5,
            'border-color': '#0F172A',
            'z-index': 9999,
          },
        },
        {
          selector: 'node.highlighted',
          style: {
            'opacity': 1,
            'z-index': 9000,
          },
        },
        {
          selector: 'node.dimmed',
          style: {
            'opacity': 0.15,
            'text-opacity': 0.2,
          },
        },
        // Global Clean Edge Style (Subtle, Thin, Neutral Slate)
        {
          selector: 'edge',
          style: {
            'width': 1.8,
            'line-color': '#94A3B8',
            'line-opacity': 0.65,
            'curve-style': 'bezier',
            'target-arrow-shape': 'triangle',
            'target-arrow-color': '#94A3B8',
            'arrow-scale': 0.75,
            'label': '',
            'font-family': 'Outfit, Inter, system-ui, sans-serif',
            'font-size': '9.5px',
            'font-weight': 700,
            'color': '#0F172A',
            'text-rotation': 'autorotate',
            'text-background-color': '#FFFFFF',
            'text-background-opacity': 0.95,
            'text-background-padding': '3px',
            'text-background-shape': 'roundrectangle',
            'text-border-width': 1,
            'text-border-color': '#CBD5E1',
            'transition-property': 'line-color, target-arrow-color, width, line-opacity, opacity',
            'transition-duration': 0.2,
          },
        },
        // Historical database edge (subtle slate-blue)
        {
          selector: 'edge[isHistorical = "true"]',
          style: {
            'line-color': '#64748B',
            'target-arrow-color': '#64748B',
            'line-opacity': 0.75,
          },
        },
        // HISTORICAL_LINK Bridge Edge: Distinct dashed amber style without excessive brightness
        {
          selector: 'edge[isBridge = "true"]',
          style: {
            'line-style': 'dashed',
            'line-dash-pattern': [6, 3],
            'line-color': '#D97706',
            'target-arrow-color': '#D97706',
            'width': 2.4,
            'line-opacity': 0.9,
          },
        },
        // Highlighted & Hovered Interactive Edges
        {
          selector: 'edge.highlighted, edge.hovered, edge:selected',
          style: {
            'line-color': '#E11D48',
            'target-arrow-color': '#E11D48',
            'line-opacity': 1,
            'width': 2.8,
            'label': 'data(displayRelation)',
            'color': '#9F1239',
            'text-background-color': '#FFF1F2',
            'text-border-color': '#FECDD3',
            'z-index': 9500,
          },
        },
        {
          selector: 'edge[isBridge = "true"].highlighted, edge[isBridge = "true"].hovered',
          style: {
            'line-color': '#B45309',
            'target-arrow-color': '#B45309',
            'color': '#78350F',
            'text-background-color': '#FEF3C7',
            'text-border-color': '#FDE68A',
            'z-index': 9600,
          },
        },
        {
          selector: 'edge.dimmed',
          style: {
            'opacity': 0.08,
          },
        },
      ],
    });

    // Execute force-directed network layout (fcose with network-core clustering)
    const layout = cy.layout({
      name: 'fcose',
      quality: 'proof',
      randomize: true,
      animate: false,
      fit: true,
      padding: 50,
      nodeDimensionsIncludeLabels: true,
      nodeRepulsion: (node: any) => {
        const type = node.data('type');
        return type === 'person' || type === 'gang' ? 18000 : 14000;
      },
      idealEdgeLength: (edge: any) => {
        const isBridge = edge.data('isBridge') === 'true';
        if (isBridge) return 175;
        const rel = edge.data('relation') || '';
        if (rel.includes('INVOLV') || rel.includes('CASE')) return 160;
        return 135;
      },
      edgeElasticity: () => 0.35,
      nestingFactor: 0.1,
      gravity: 0.28,
      gravityRangeCompound: 1.5,
      gravityCompound: 1.0,
      gravityRange: 3.8,
      numIter: 3500,
      tile: true,
      tilingPaddingVertical: 45,
      tilingPaddingHorizontal: 45,
      nodeSeparation: 90,
      stop: () => {
        cy.fit(undefined, 50);
      }
    } as any);

    layout.run();
    cyRef.current = cy;

    // Node Hover: Highlight immediate connected neighborhood & dim distant nodes
    cy.on('mouseover', 'node', (evt: EventObject) => {
      const node = evt.target as NodeSingular;
      const neighborhood = node.closedNeighborhood();

      cy.elements().removeClass('highlighted hovered hovered-center');
      cy.elements().not(neighborhood).addClass('dimmed');
      neighborhood.addClass('highlighted');
      node.addClass('hovered-center');
    });

    cy.on('mouseout', 'node', () => {
      const activeSelectedId = selectedNodeIdRef.current;
      if (activeSelectedId) {
        const selectedNode = cy.$id(activeSelectedId);
        if (selectedNode.length > 0) {
          const neighborhood = selectedNode.closedNeighborhood();
          cy.elements().removeClass('highlighted hovered hovered-center dimmed');
          cy.elements().not(neighborhood).addClass('dimmed');
          neighborhood.addClass('highlighted');
          selectedNode.addClass('hovered-center');
          return;
        }
      }

      cy.elements().removeClass('dimmed highlighted hovered hovered-center');
    });

    // Node Tap: Open Drawer for clicked entity (Person, Case, Gang, etc.)
    cy.on('tap', 'node', (evt: EventObject) => {
      const targetNode = evt.target as NodeSingular;
      const nodeId = String(targetNode.data('id'));

      const neighborhood = targetNode.closedNeighborhood();
      cy.elements().removeClass('dimmed highlighted hovered hovered-center');
      cy.elements().not(neighborhood).addClass('dimmed');
      neighborhood.addClass('highlighted');
      targetNode.addClass('hovered-center');

      selectPersonNode(nodeId);
    });

    // Background Click: Clear selection & close tooltips/drawers
    cy.on('tap', (evt: EventObject) => {
      if (evt.target === cy) {
        cy.elements().removeClass('dimmed highlighted hovered hovered-center');
        closeDrawer();
        setEdgeTooltip(null);
      }
    });

    // Edge Hover/Tap: Highlight edge & Display Provenance Tooltip
    cy.on('mouseover tap', 'edge', (evt: EventObject) => {
      const edge = evt.target as EdgeSingular;
      const pos = evt.renderedPosition || evt.position;
      const containerRect = containerRef.current?.getBoundingClientRect();

      edge.addClass('hovered');

      if (containerRect && pos) {
        setEdgeTooltip({
          visible: true,
          x: pos.x,
          y: pos.y,
          relation: edge.data('relation') || 'Connected',
          displayRelation: edge.data('displayRelation') || 'CONNECTED',
          reason: edge.data('reason') || 'Intelligence Link',
          evidence: edge.data('evidence') || edge.data('reason') || '',
          confidence: edge.data('confidence') || 0.85,
          sourceName: edge.data('sourceName') || edge.data('source'),
          targetName: edge.data('targetName') || edge.data('target'),
          weight: edge.data('weight') ?? 1.0,
          provenance: edge.data('provenance'),
          isBridge: edge.data('isBridge') === 'true',
          isHistorical: edge.data('isHistorical') === 'true',
        });
      }
    });

    cy.on('mouseout', 'edge', (evt: EventObject) => {
      const edge = evt.target as EdgeSingular;
      edge.removeClass('hovered');
      setEdgeTooltip(null);
    });

    return () => {
      if (cyRef.current) {
        cyRef.current.destroy();
        cyRef.current = null;
      }
    };
  }, [
    nodes,
    edges,
    isLoading,
    isError,
    isEmpty,
    isAnalyzed,
    communityColorMap,
    highlightedNodeIds,
    typeFilters,
    getNormalizedType,
    calculateNodeDimensions,
    selectPersonNode,
    closeDrawer,
  ]);

  // Handle Search Input: Center & Highlight matched nodes
  useEffect(() => {
    if (!cyRef.current) return;
    const cy = cyRef.current;
    const q = searchQuery.trim().toLowerCase();

    if (!q) {
      if (!selectedNodeId) {
        cy.elements().removeClass('dimmed highlighted hovered-center');
      }
      return;
    }

    const matchingNodes = cy.nodes().filter((node) => {
      const label = (node.data('label') || '').toLowerCase();
      const id = (node.data('id') || '').toLowerCase();
      return label.includes(q) || id.includes(q);
    });

    if (matchingNodes.length > 0) {
      cy.elements().removeClass('dimmed highlighted hovered-center');
      cy.elements().not(matchingNodes).addClass('dimmed');
      matchingNodes.addClass('highlighted hovered-center');

      // Auto-fit around the first matching search result smoothly
      const primaryTarget = matchingNodes.first();
      cy.animate({
        center: { eles: primaryTarget },
        zoom: Math.max(cy.zoom(), 1.15),
        duration: 350,
      });
    } else {
      cy.elements().addClass('dimmed');
    }
  }, [searchQuery, selectedNodeId]);

  // Canvas Control Handlers
  const handleZoomIn = () => {
    if (cyRef.current) {
      cyRef.current.animate({
        zoom: cyRef.current.zoom() * 1.25,
        duration: 250,
      });
    }
  };

  const handleZoomOut = () => {
    if (cyRef.current) {
      cyRef.current.animate({
        zoom: cyRef.current.zoom() * 0.8,
        duration: 250,
      });
    }
  };

  const handleResetView = () => {
    if (cyRef.current) {
      cyRef.current.animate({
        fit: { eles: cyRef.current.elements(), padding: 50 },
        duration: 300,
      });
    }
  };

  const handleReLayout = () => {
    if (cyRef.current) {
      const layout = cyRef.current.layout({
        name: 'fcose',
        quality: 'proof',
        randomize: false,
        animate: true,
        animationDuration: 600,
        fit: true,
        padding: 50,
      } as any);
      layout.run();
    }
  };

  const handleSelectSuspectFromPanel = (suspectId: string) => {
    selectPersonNode(suspectId);
    if (cyRef.current) {
      const cy = cyRef.current;
      const target = cy.$id(suspectId);
      if (target.length > 0) {
        const neighborhood = target.closedNeighborhood();
        cy.elements().removeClass('dimmed highlighted hovered hovered-center');
        cy.elements().not(neighborhood).addClass('dimmed');
        neighborhood.addClass('highlighted');
        target.addClass('hovered-center');

        cy.animate({
          center: { eles: target },
          zoom: Math.max(cy.zoom(), 1.25),
          duration: 400,
        });
      }
    }
  };

  const selectedNodeObject = nodes.find((n) => String(n.id) === String(selectedNodeId));

  return (
    <div className="p-4 sm:p-5 h-full flex flex-col space-y-3 max-w-[1680px] mx-auto overflow-hidden font-sans">
      {/* Top Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight font-display">
              {viewMode === 'fir'
                ? 'FIR Intelligence Network Graph'
                : viewMode === 'connected'
                ? 'Connected Intelligence Network Graph'
                : 'Global Criminal Network Graph'}
            </h1>

            {/* 3-Mode Visualizer Selector */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-full border border-slate-300 shadow-xs text-xs font-black">
              {activeFirDocumentId && (
                <>
                  <button
                    onClick={() => setViewMode('fir')}
                    className={`px-3 py-1 rounded-full transition-all flex items-center gap-1.5 cursor-pointer ${
                      viewMode === 'fir'
                        ? 'bg-[#E11D48] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="View only entities & relationships extracted from current FIR"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>FIR Mode</span>
                  </button>

                  <button
                    onClick={() => setViewMode('connected')}
                    className={`px-3 py-1 rounded-full transition-all flex items-center gap-1.5 cursor-pointer ${
                      viewMode === 'connected'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="View current FIR connected to verified historical database records"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Connected Mode</span>
                  </button>
                </>
              )}

              <button
                onClick={() => setViewMode('global')}
                className={`px-3 py-1 rounded-full transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'global'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="View existing historical seeded criminal network"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Global Graph</span>
              </button>
            </div>
          </div>

          {/* Subtitle & Connected Mode Explanation */}
          <div className="text-xs text-slate-500 font-semibold mt-1 flex items-center gap-2 flex-wrap">
            {viewMode === 'fir' && activeFirDocumentId && (
              <span>
                Visualizing extracted entities & relationships from <strong className="text-slate-900">{activeFirDocumentName || activeFirDocumentId}</strong>.
              </span>
            )}
            {viewMode === 'connected' && (
              <span className="flex items-center gap-2">
                <span className="text-amber-700 font-bold">
                  Current FIR + verified historical connections
                </span>
                {resolutionSummary && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-700 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
                    Historical connections: <strong className="text-amber-900">{resolutionSummary.confirmed_matches + resolutionSummary.possible_matches}</strong>
                    &nbsp;• Cases: <strong className="text-amber-900">{resolutionSummary.connected_historical_cases}</strong>
                  </span>
                )}
              </span>
            )}
            {viewMode === 'global' && (
              <span>
                Interactive multi-entity intelligence visualization powered by SentinelX Graph Engine (Global Database).
              </span>
            )}
          </div>
        </div>

        {/* Search, Filter Controls & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Depth Control in Connected Mode */}
          {viewMode === 'connected' && (
            <div className="flex items-center gap-1 bg-amber-50 p-1 rounded-full border border-amber-200 shadow-xs text-xs font-black">
              <span className="px-2 text-[10px] text-amber-800 font-mono uppercase">Depth:</span>
              <button
                onClick={() => setHistoricalDepth(1)}
                className={`px-2.5 py-0.5 rounded-full text-[11px] transition-all cursor-pointer ${
                  historicalDepth === 1 ? 'bg-amber-600 text-white' : 'text-amber-700 hover:text-amber-900'
                }`}
                title="Direct historical connections only"
              >
                Depth 1
              </button>
              <button
                onClick={() => setHistoricalDepth(2)}
                className={`px-2.5 py-0.5 rounded-full text-[11px] transition-all cursor-pointer ${
                  historicalDepth === 2 ? 'bg-amber-600 text-white' : 'text-amber-700 hover:text-amber-900'
                }`}
                title="Expand to secondary historical relationships"
              >
                Expand (Depth 2)
              </button>
            </div>
          )}

          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search current & historical..."
              className="bg-white border border-slate-200 rounded-full pl-9 pr-3 py-1.5 text-xs text-slate-800 font-bold placeholder-slate-400 focus:outline-none focus:border-[#E11D48] shadow-xs w-48 sm:w-56"
            />
          </div>

          {/* Filter chips by Node Type */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-full border border-slate-200 shadow-xs text-xs font-extrabold">
            {Object.entries(CATEGORY_META).map(([typeKey, { label, color }]) => (
              <button
                key={typeKey}
                onClick={() => setTypeFilters((prev) => ({ ...prev, [typeKey]: !prev[typeKey] }))}
                className={`px-2.5 py-1 rounded-full transition-all flex items-center gap-1.5 cursor-pointer ${
                  typeFilters[typeKey] ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Analyze Network Button */}
          <button
            onClick={analyzeNetwork}
            disabled={isAnalyzing || isLoading || isEmpty}
            className="px-4 py-1.5 rounded-full bg-[#E11D48] hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
            <span>{isAnalyzing ? 'Analyzing...' : 'Analyze Network'}</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Graph Visualizer + Right Column (Drawer or Top Suspects) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-0">
        
        {/* Graph Visualizer Canvas Card with Subtle Radar Dot Grid */}
        <div className={`relative donezo-card overflow-hidden flex flex-col ${selectedNodeId || isAnalyzed ? 'lg:col-span-8 xl:col-span-9' : 'lg:col-span-12'}`}>
          
          {/* Top-Left Category Legend */}
          <div className="absolute top-3 left-3 z-10 bg-white/95 backdrop-blur-md border border-slate-200/90 px-3.5 py-2.5 rounded-xl shadow-sm space-y-1.5 text-xs text-slate-800 pointer-events-auto">
            <div className="text-slate-400 text-[9px] font-mono uppercase tracking-wider font-black">
              Intelligence Nodes
            </div>
            <div className="grid grid-cols-2 gap-x-3.5 gap-y-1.5">
              {/* Person: Red Circle */}
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full shrink-0 bg-[#DC2626] border border-white shadow-xs" />
                <span className="text-slate-800 font-extrabold text-[11px]">Person</span>
              </div>
              {/* Case: Blue Round Rectangle */}
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-2.5 rounded-xs shrink-0 bg-[#0284C7] border border-white shadow-xs" />
                <span className="text-slate-800 font-extrabold text-[11px]">Case / FIR</span>
              </div>
              {/* Location: Green Diamond */}
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rotate-45 shrink-0 bg-[#059669] border border-white shadow-xs" />
                <span className="text-slate-800 font-extrabold text-[11px]">Location</span>
              </div>
              {/* Vehicle: Amber Hexagon */}
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-xs shrink-0 bg-[#D97706] border border-white shadow-xs" style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }} />
                <span className="text-slate-800 font-extrabold text-[11px]">Vehicle</span>
              </div>
              {/* Gang: Purple Octagon */}
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-xs shrink-0 bg-[#7C3AED] border border-white shadow-xs" style={{ clipPath: 'polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)' }} />
                <span className="text-slate-800 font-extrabold text-[11px]">Gang / Org</span>
              </div>
              {/* Phone / Identifier: Cyan Circle */}
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-[#0891B2] border border-white shadow-xs" />
                <span className="text-slate-800 font-extrabold text-[11px]">Phone</span>
              </div>
            </div>

            {/* Edge Legend in Connected Mode */}
            {viewMode === 'connected' && (
              <div className="pt-1.5 border-t border-slate-200 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-0.5 border-t-2 border-dashed border-amber-500 shrink-0" />
                  <span className="text-amber-800 font-bold text-[10px]">Historical Link</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-0.5 bg-slate-400 shrink-0" />
                  <span className="text-slate-600 font-bold text-[10px]">Documented Edge</span>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Hint Indicator */}
          <div className="absolute top-3 right-3 z-10 hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-semibold shadow-xs">
            <Eye className="w-3 h-3 text-rose-400" />
            <span>Click any entity or case to inspect connections & resolution provenance</span>
          </div>

          {/* Floating Zoom & Layout Controls */}
          <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-full shadow-sm">
            <button 
              onClick={handleZoomIn} 
              className="p-1.5 text-slate-600 hover:text-rose-700 rounded-full hover:bg-slate-100 transition-all cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button 
              onClick={handleZoomOut} 
              className="p-1.5 text-slate-600 hover:text-rose-700 rounded-full hover:bg-slate-100 transition-all cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button 
              onClick={handleResetView} 
              className="p-1.5 text-slate-600 hover:text-rose-700 rounded-full hover:bg-slate-100 transition-all cursor-pointer"
              title="Fit View"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button 
              onClick={handleReLayout} 
              className="p-1.5 text-slate-600 hover:text-rose-700 rounded-full hover:bg-slate-100 transition-all cursor-pointer"
              title="Re-balance Force Layout"
            >
              <Compass className="w-4 h-4" />
            </button>
          </div>

          {/* Clean Provenance Edge Hover/Tap Tooltip */}
          {edgeTooltip && edgeTooltip.visible && (
            <div
              className="absolute z-20 pointer-events-none bg-slate-950/95 text-white text-xs p-3.5 rounded-2xl shadow-2xl border border-slate-700 font-sans space-y-2 -translate-x-1/2 -translate-y-full mb-3 max-w-sm backdrop-blur-md animate-in fade-in zoom-in-95 duration-150"
              style={{ left: edgeTooltip.x, top: edgeTooltip.y }}
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                <div className="flex items-center gap-1.5 font-black font-mono text-[10px] uppercase text-rose-400">
                  <Layers className="w-3.5 h-3.5" />
                  <span>{edgeTooltip.displayRelation}</span>
                </div>
                {edgeTooltip.confidence && (
                  <span className="text-[10px] font-mono text-emerald-400 font-black px-1.5 py-0.2 rounded bg-emerald-950/80 border border-emerald-800/60">
                    {Math.round(edgeTooltip.confidence * 100)}% Confidence
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-200">
                <span className="text-white">{edgeTooltip.sourceName}</span>
                <ChevronRight className="w-3 h-3 text-rose-400 shrink-0" />
                <span className="text-white">{edgeTooltip.targetName}</span>
              </div>

              {edgeTooltip.evidence ? (
                <p className="text-[11px] text-slate-300 font-normal italic leading-snug border-l-2 border-rose-500 pl-2">
                  "{edgeTooltip.evidence}"
                </p>
              ) : (
                <p className="text-[11px] text-slate-400 font-medium leading-tight">
                  {edgeTooltip.reason}
                </p>
              )}

              {edgeTooltip.provenance && (
                <div className="text-[9px] font-mono text-slate-400 pt-1 border-t border-slate-800">
                  Provenance: <span className="text-slate-300">{edgeTooltip.provenance}</span>
                </div>
              )}
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="w-full h-full flex flex-col items-center justify-center space-y-3 text-slate-500 bg-slate-50/50">
              <RefreshCw className="w-8 h-8 text-[#E11D48] animate-spin" />
              <p className="text-xs font-bold">Computing Force-Directed Graph Layout...</p>
            </div>
          )}

          {/* Error State */}
          {!isLoading && isError && (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-slate-50/50">
              <AlertCircle className="w-10 h-10 text-rose-500" />
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Failed to Load Network Graph</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  {error?.message || 'Unable to connect to backend endpoint.'}
                </p>
              </div>
              <button
                onClick={() => refetch()}
                className="px-4 py-1.5 rounded-full bg-[#E11D48] hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Connection</span>
              </button>
            </div>
          )}

          {/* Empty State */}
          {!isLoading && !isError && isEmpty && (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2 bg-slate-50/50">
              <ShieldAlert className="w-10 h-10 text-slate-400" />
              <h3 className="text-sm font-extrabold text-slate-900">No Graph Data Available</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                Upload an FIR document or verify database records to generate intelligence relationships.
              </p>
            </div>
          )}

          {/* Cytoscape Canvas Container with High-Res Dot-Grid Texture */}
          {!isLoading && !isError && !isEmpty && (
            <div
              ref={containerRef}
              className="w-full h-full cursor-grab active:cursor-grabbing"
              style={{
                backgroundColor: '#F8FAFC',
                backgroundImage: 'radial-gradient(#CBD5E1 1.25px, transparent 1.25px)',
                backgroundSize: '24px 24px',
              }}
            />
          )}
        </div>

        {/* Right Side Column: Suspect Drawer or Top Risk Suspects Panel */}
        <div className={`space-y-3 ${selectedNodeId || isAnalyzed ? 'lg:col-span-4 xl:col-span-3' : 'hidden'}`}>
          {/* Node Details Drawer (when node is clicked) */}
          {selectedNodeId ? (
            <SuspectDrawer
              nodeId={selectedNodeId}
              nodeData={selectedNodeObject}
              details={nodeDetails}
              allNodes={nodes}
              allEdges={edges}
              isLoading={isDrawerLoading}
              isError={isDrawerError}
              error={drawerError}
              onClose={closeDrawer}
              onRetry={refetchDetails}
            />
          ) : isAnalyzed && topRiskSuspects.length > 0 ? (
            /* Top Risk Suspects Panel */
            <div className="donezo-card p-4 space-y-3 max-h-full overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#E11D48]" />
                  <h3 className="text-sm font-extrabold text-slate-900 font-display">
                    {activeFirDocumentId ? 'FIR Top Risk Suspects' : 'Top Risk Suspects'}
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold bg-rose-100 text-rose-800">
                  {topRiskSuspects.length} Identified
                </span>
              </div>

              <div className="space-y-2">
                {topRiskSuspects.map((suspect, idx) => (
                  <div
                    key={suspect.id || idx}
                    onClick={() => handleSelectSuspectFromPanel(suspect.id)}
                    className="p-3 rounded-xl bg-slate-50 hover:bg-rose-50/90 border border-slate-200/80 hover:border-rose-300 transition-all cursor-pointer space-y-1 group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-rose-600 text-white font-mono font-bold text-[10px] flex items-center justify-center group-hover:scale-105 transition-transform">
                          #{idx + 1}
                        </span>
                        <span className="font-extrabold text-slate-900 text-xs font-display">{suspect.name}</span>
                      </div>
                      <span className="font-mono font-black text-rose-600 text-xs">
                        {Math.round(suspect.riskScore)}/100
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold pt-0.5">
                      <span>{suspect.gang || 'Syndicate Member'}</span>
                      {suspect.community_id !== undefined && (
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 font-mono font-bold">
                          Comm #{suspect.community_id}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

      </div>
    </div>
  );
};

export default NetworkGraph;
