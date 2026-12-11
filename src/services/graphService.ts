import { GraphAPIResponse, NetworkNode, NetworkEdge, Suspect, GangCluster, ExtractedEntity } from '../types/intelligence';
import { initialNodes, initialEdges, mockSuspects, mockGangClusters } from '../data/mockIntelligenceData';

const API_BASE_URL = import.meta.env.VITE_GRAPH_API_URL || '/api/graph';

// In-memory graph state for dynamic FIR/Excel processing & node injection
let activeNodes: NetworkNode[] = initialNodes.map((n) => ({
  ...n,
  type: (n.type === 'criminal' ? 'person' : n.type) as NetworkNode['type'],
}));

let activeEdges: NetworkEdge[] = [...initialEdges];
let lastInjectedNodeId: string | null = null;

/**
 * Normalizes node types from FastAPI / external services
 */
function normalizeNodes(rawNodes: any[]): NetworkNode[] {
  if (!Array.isArray(rawNodes)) return activeNodes;

  return rawNodes.map((node: any, idx: number) => {
    const rawType = (node.type || node.entity_type || node.category || 'person').toString().toLowerCase();
    let type: NetworkNode['type'] = 'person';
    if (rawType.includes('case') || rawType.includes('fir')) type = 'case';
    else if (rawType.includes('loc') || rawType.includes('place')) type = 'location';
    else if (rawType.includes('veh') || rawType.includes('car')) type = 'vehicle';
    else if (rawType.includes('gang') || rawType.includes('group') || rawType.includes('org')) type = 'gang';

    return {
      id: node.id || node.node_id || `node-${idx}`,
      name: node.name || node.label || node.title || `Node #${idx + 1}`,
      alias: node.alias || node.nickname,
      type: type,
      riskScore: node.riskScore ?? node.risk_score ?? node.score ?? 80,
      age: node.age,
      gang: node.gang || node.community,
      degreeCentrality: node.degreeCentrality ?? node.degree_centrality ?? 0.7,
      betweennessCentrality: node.betweennessCentrality ?? node.betweenness_centrality ?? 0.6,
      connectedCasesCount: node.connectedCasesCount ?? node.connected_cases_count ?? 2,
      connectedPeopleCount: node.connectedPeopleCount ?? node.connected_people_count ?? 4,
      previousRecords: node.previousRecords || node.previous_records,
      locationName: node.locationName || node.location_name || node.location,
      vehiclePlate: node.vehiclePlate || node.vehicle_plate,
      x: node.x ?? (200 + (idx * 90) % 600),
      y: node.y ?? (150 + (idx * 70) % 400),
    };
  });
}

function normalizeEdges(rawEdges: any[]): NetworkEdge[] {
  if (!Array.isArray(rawEdges)) return activeEdges;
  return rawEdges.map((edge: any, idx: number) => ({
    id: edge.id || edge.edge_id || `edge-${idx}`,
    source: edge.source || edge.from || edge.src,
    target: edge.target || edge.to || edge.tgt,
    type: edge.type || edge.relation || 'associated_with',
    label: edge.label || edge.type || edge.relation || 'Connected',
    strength: edge.strength ?? edge.weight ?? 0.8,
    caseRef: edge.caseRef || edge.case_ref,
  }));
}

export function getLastInjectedNodeId(): string | null {
  return lastInjectedNodeId;
}

/**
 * Injects a live extracted NetworkX/Cytoscape graph payload from FastAPI into the active graph
 */
export function injectDynamicFirGraph(graphPayload: {
  nodes: any[];
  edges: any[];
  analytics_summary?: any;
}): { newNodesCount: number; newEdgesCount: number; firstNodeId: string } {
  if (!graphPayload || !Array.isArray(graphPayload.nodes)) {
    return { newNodesCount: 0, newEdgesCount: 0, firstNodeId: '' };
  }

  const normalizedNewNodes: NetworkNode[] = graphPayload.nodes.map((n, idx) => {
    const rawType = (n.type || n.entity_type || 'person').toString().toLowerCase();
    let nodeType: NetworkNode['type'] = 'person';
    if (rawType.includes('case') || rawType.includes('fir')) nodeType = 'case';
    else if (rawType.includes('loc') || rawType.includes('place')) nodeType = 'location';
    else if (rawType.includes('veh') || rawType.includes('car')) nodeType = 'vehicle';
    else if (rawType.includes('gang') || rawType.includes('org') || rawType.includes('group')) nodeType = 'gang';

    return {
      id: n.id || `fir-node-${idx}`,
      name: n.label || n.name || `Node ${n.id}`,
      alias: n.aliases?.[0] || 'None',
      type: nodeType,
      riskScore: n.risk_score ?? n.riskScore ?? 50.0,
      riskTier: n.risk_tier,
      degreeCentrality: n.degree_centrality ?? n.degreeCentrality ?? 0.5,
      betweennessCentrality: n.betweenness ?? n.betweennessCentrality ?? 0.4,
      connectedCasesCount: 1,
      connectedPeopleCount: n.degree || 2,
      community: n.community_id || 'G001',
      shapExplanation: n.shap_explanation,
      keyRiskDrivers: n.key_risk_drivers,
      x: 200 + (idx * 110) % 700,
      y: 150 + (idx * 85) % 450,
    };
  });

  const normalizedNewEdges: NetworkEdge[] = (graphPayload.edges || []).map((e, idx) => ({
    id: e.id || `fir-edge-${idx}`,
    source: e.source,
    target: e.target,
    type: e.type || e.relationship_type || 'communicated_with',
    label: e.type || e.relationship_type || 'Associated',
    strength: e.confidence ?? e.weight ?? 0.85,
    evidence: e.evidence || '',
    confidence: e.confidence ?? 0.85,
  }));

  // Replace or prepend active graph with new extracted nodes & edges
  activeNodes = [...normalizedNewNodes, ...activeNodes.filter(existing => !normalizedNewNodes.some(n => n.id === existing.id))];
  activeEdges = [...normalizedNewEdges, ...activeEdges.filter(existing => !normalizedNewEdges.some(e => e.id === existing.id))];

  const firstPerson = normalizedNewNodes.find(n => n.type === 'person') || normalizedNewNodes[0];
  lastInjectedNodeId = firstPerson ? firstPerson.id : null;

  return {
    newNodesCount: normalizedNewNodes.length,
    newEdgesCount: normalizedNewEdges.length,
    firstNodeId: lastInjectedNodeId || '',
  };
}

/**
 * Dynamically injects new FIR entities into the Knowledge Graph
 */
export function injectFirEntitiesIntoGraph(firInfo: {
  caseId: string;
  caseTitle: string;
  filename: string;
  entities: ExtractedEntity[];
}): { newNodesCount: number; newEdgesCount: number; caseNodeId: string } {
  const caseNodeId = `case-${Date.now()}`;
  lastInjectedNodeId = caseNodeId;

  const newCaseNode: NetworkNode = {
    id: caseNodeId,
    name: `${firInfo.caseId}: ${firInfo.caseTitle}`,
    type: 'case',
    riskScore: 92,
    category: 'Extracted FIR Case',
    degreeCentrality: 0.78,
    betweennessCentrality: 0.65,
    connectedCasesCount: 0,
    connectedPeopleCount: firInfo.entities.filter((e) => e.type === 'criminal' || e.type === 'person').length,
    locationName: firInfo.entities.find((e) => e.type === 'location')?.name || 'Delhi NCR',
    x: 480 + (Math.random() * 80 - 40),
    y: 220 + (Math.random() * 80 - 40),
  };

  const addedNodes: NetworkNode[] = [newCaseNode];
  const addedEdges: NetworkEdge[] = [];

  firInfo.entities.forEach((entity, idx) => {
    let targetNode = activeNodes.find(
      (n) => n.name.toLowerCase().includes(entity.name.toLowerCase()) || entity.name.toLowerCase().includes(n.name.toLowerCase())
    );

    if (!targetNode) {
      const entityType = entity.type === 'criminal' ? 'person' : entity.type;
      targetNode = {
        id: `node-${Date.now()}-${idx}`,
        name: entity.name,
        type: entityType as NetworkNode['type'],
        riskScore: Math.floor(75 + Math.random() * 20),
        degreeCentrality: +(0.4 + Math.random() * 0.4).toFixed(2),
        betweennessCentrality: +(0.3 + Math.random() * 0.5).toFixed(2),
        connectedCasesCount: 1,
        connectedPeopleCount: 3,
        x: 300 + Math.random() * 350,
        y: 150 + Math.random() * 300,
      };
      addedNodes.push(targetNode);
      activeNodes.push(targetNode);
    }

    const edgeId = `edge-${Date.now()}-${idx}`;
    const newEdge: NetworkEdge = {
      id: edgeId,
      source: targetNode.id,
      target: caseNodeId,
      type: entity.type === 'criminal' || entity.type === 'person' ? 'involved_in' : 'associated_with',
      label: entity.details.length > 20 ? entity.details.slice(0, 20) + '…' : entity.details,
      strength: 0.9,
      caseRef: firInfo.caseId,
    };

    addedEdges.push(newEdge);
    activeEdges.push(newEdge);
  });

  if (!activeNodes.some((n) => n.id === caseNodeId)) {
    activeNodes.push(newCaseNode);
  }

  return {
    newNodesCount: addedNodes.length,
    newEdgesCount: addedEdges.length,
    caseNodeId,
  };
}

/**
 * Parses and injects Excel / CSV rows into the Knowledge Graph
 */
export function injectExcelGraphData(fileName: string, rowsData?: Array<{
  suspectName: string;
  alias?: string;
  caseRef: string;
  location: string;
  vehiclePlate?: string;
  gang?: string;
}>): { newNodesCount: number; newEdgesCount: number; firstNodeId: string } {
  const timestamp = Date.now();
  const defaultRows = rowsData || [
    { suspectName: 'Ramesh "Don" Yadav', alias: 'Don', caseRef: 'FIR-2026-EXCEL-01', location: 'Noida Hub', vehiclePlate: 'UP-16-BX-1122', gang: 'Syndicate Alpha' },
    { suspectName: 'Suraj "Racer" Verma', alias: 'Racer', caseRef: 'FIR-2026-EXCEL-02', location: 'Gurgaon Toll Gate', vehiclePlate: 'HR-26-CZ-8899', gang: 'Cobra Syndicate' }
  ];

  let newNodesCount = 0;
  let newEdgesCount = 0;
  let firstNodeId = '';

  defaultRows.forEach((row, i) => {
    const caseId = `case-excel-${timestamp}-${i}`;
    const personId = `person-excel-${timestamp}-${i}`;
    const locId = `loc-excel-${timestamp}-${i}`;
    const vehId = `veh-excel-${timestamp}-${i}`;

    if (!firstNodeId) firstNodeId = personId;

    const caseNode: NetworkNode = {
      id: caseId,
      name: `${row.caseRef}: Excel Ingested FIR`,
      type: 'case',
      riskScore: 88,
      degreeCentrality: 0.72,
      betweennessCentrality: 0.61,
      connectedCasesCount: 0,
      connectedPeopleCount: 2,
      locationName: row.location,
      x: 350 + i * 140,
      y: 180 + i * 80,
    };

    const personNode: NetworkNode = {
      id: personId,
      name: row.suspectName,
      alias: row.alias || 'Unknown',
      type: 'person',
      riskScore: 91,
      gang: row.gang || 'Syndicate Alpha',
      degreeCentrality: 0.81,
      betweennessCentrality: 0.76,
      connectedCasesCount: 3,
      connectedPeopleCount: 6,
      locationName: row.location,
      previousRecords: [row.caseRef],
      x: 250 + i * 140,
      y: 280 + i * 80,
    };

    const locNode: NetworkNode = {
      id: locId,
      name: row.location,
      type: 'location',
      riskScore: 78,
      degreeCentrality: 0.55,
      betweennessCentrality: 0.49,
      connectedCasesCount: 2,
      connectedPeopleCount: 4,
      x: 480 + i * 140,
      y: 350 + i * 80,
    };

    activeNodes.push(caseNode, personNode, locNode);
    newNodesCount += 3;

    if (row.vehiclePlate) {
      const vehNode: NetworkNode = {
        id: vehId,
        name: `Vehicle ${row.vehiclePlate}`,
        type: 'vehicle',
        riskScore: 82,
        vehiclePlate: row.vehiclePlate,
        degreeCentrality: 0.60,
        betweennessCentrality: 0.52,
        connectedCasesCount: 1,
        connectedPeopleCount: 2,
        x: 180 + i * 140,
        y: 380 + i * 80,
      };
      activeNodes.push(vehNode);
      newNodesCount += 1;

      activeEdges.push({
        id: `edge-veh-${timestamp}-${i}`,
        source: personId,
        target: vehId,
        type: 'same_vehicle',
        label: 'Excel Tracked Vehicle',
        strength: 0.85
      });
      newEdgesCount += 1;
    }

    activeEdges.push(
      {
        id: `edge-pc-${timestamp}-${i}`,
        source: personId,
        target: caseId,
        type: 'involved_in',
        label: 'Primary Accused in Excel Record',
        strength: 0.95,
        caseRef: row.caseRef
      },
      {
        id: `edge-lc-${timestamp}-${i}`,
        source: personId,
        target: locId,
        type: 'same_location',
        label: 'Excel Location Match',
        strength: 0.80
      }
    );
    newEdgesCount += 2;
  });

  lastInjectedNodeId = firstNodeId;

  return {
    newNodesCount,
    newEdgesCount,
    firstNodeId
  };
}

/**
 * Uploads an FIR file directly to backend API
 */
export async function uploadFirToBackend(file: File): Promise<any> {
  try {
    const formData = new FormData();
    formData.append('file', file);

    const endpoints = [
      `${API_BASE_URL}/upload-fir`,
      `${API_BASE_URL}/upload`,
      `http://localhost:8001/upload`,
      `http://localhost:8001/api/graph/upload`
    ];

    for (const url of endpoints) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          body: formData,
        });

        if (response.ok) {
          const data = await response.json();
          const parsedNodes = data.nodes || data.graph?.nodes;
          const parsedEdges = data.edges || data.graph?.edges;
          if (parsedNodes) activeNodes = normalizeNodes(parsedNodes);
          if (parsedEdges) activeEdges = normalizeEdges(parsedEdges);
          return data;
        }
      } catch (err) {
        // Try next candidate URL
      }
    }
  } catch (error) {
    console.warn('[graphService] Backend upload-fir failed, running local graph parser:', error);
  }

  return injectFirEntitiesIntoGraph({
    caseId: `FIR-${Date.now().toString().slice(-4)}`,
    caseTitle: file.name.replace(/\.[^/.]+$/, ''),
    filename: file.name,
    entities: []
  });
}

/**
 * Fetches complete graph API response payload from FastAPI backend
 */
export async function fetchFullGraphResponse(): Promise<GraphAPIResponse> {
  // Candidate URLs commonly used in FastAPI projects
  const candidateUrls = [
    API_BASE_URL,
    'http://localhost:8001/api/graph',
    'http://localhost:8001/graph',
    'http://localhost:8001/',
    'http://127.0.0.1:8001/api/graph',
    'http://127.0.0.1:8001/graph'
  ];

  for (const url of candidateUrls) {
    try {
      const response = await fetch(url, {
        headers: { 'Accept': 'application/json' },
      });

      if (response.ok) {
        const data = await response.json();
        
        const rawNodes = data.graph?.nodes || data.nodes || (Array.isArray(data) ? data : []);
        const rawEdges = data.graph?.edges || data.edges || data.links || [];
        const rawSuspects = data.important_nodes || data.suspects || data.rankings || mockSuspects;
        const rawCommunities = data.communities || data.gangs || data.clusters || mockGangClusters;

        if (rawNodes.length > 0) {
          activeNodes = normalizeNodes(rawNodes);
          activeEdges = normalizeEdges(rawEdges);

          // Try fetching live analysis calculations from backend
          let liveSuspects = rawSuspects;
          let liveCommunities = rawCommunities;

          try {
            const analyzeUrl = url.endsWith('/api/graph') ? `${url}/analyze` : 'http://127.0.0.1:8001/api/graph/analyze';
            const analyzeRes = await fetch(analyzeUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' } });
            if (analyzeRes.ok) {
              const analyzeData = await analyzeRes.json();
              if (analyzeData.important_nodes) {
                liveSuspects = analyzeData.important_nodes.map((n: any) => ({
                  id: n.id,
                  name: n.name,
                  alias: n.name.includes('"') ? n.name.split('"')[1] : n.name,
                  riskScore: Math.round(n.risk_score || 80),
                  degreeCentrality: n.degree_centrality || 0,
                  betweennessCentrality: n.betweenness_centrality || 0,
                  community: n.community || 'Syndicate',
                  connectedCasesCount: 1,
                  connectedPeopleCount: 2,
                  previousRecords: [],
                  age: 38
                }));
              }
              if (analyzeData.communities) {
                liveCommunities = analyzeData.communities.map((c: any) => ({
                  id: c.community_id,
                  name: `Syndicate Cluster ${c.community_id}`,
                  dominantActivity: 'Cross-Border Operations',
                  riskScore: 88,
                  membersCount: c.members.length,
                  members: c.members,
                  threatLevel: 'HIGH',
                  territory: 'Delhi NCR & Western Corridor'
                }));
              }
            }
          } catch (e) {
            // fallback to mock if analyze fetch fails
          }

          return {
            graph: {
              nodes: activeNodes,
              edges: activeEdges,
            },
            important_nodes: liveSuspects,
            communities: liveCommunities,
          };
        }
      }
    } catch (error) {
      // Continue trying candidate URLs
    }
  }

  // Standalone fallback
  return {
    graph: {
      nodes: activeNodes,
      edges: activeEdges,
    },
    important_nodes: mockSuspects,
    communities: mockGangClusters,
  };
}

/**
 * Fetches network graph data (nodes and edges)
 */
export async function fetchGraphData(): Promise<{ nodes: NetworkNode[]; edges: NetworkEdge[] }> {
  const full = await fetchFullGraphResponse();
  return full.graph;
}

/**
 * Fetches suspect rankings (important_nodes)
 */
export async function fetchSuspectRankings(): Promise<Suspect[]> {
  const full = await fetchFullGraphResponse();
  return full.important_nodes;
}

/**
 * Fetches community and gang detection results (communities)
 */
export async function fetchCommunities(): Promise<GangCluster[]> {
  const full = await fetchFullGraphResponse();
  return full.communities;
}
