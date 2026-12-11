export type EntityType = 'Person' | 'Case' | 'Location' | 'Vehicle' | 'Gang' | 'Phone' | 'person' | 'case' | 'location' | 'vehicle' | 'gang' | 'phone';

export type GraphViewMode = 'fir' | 'connected' | 'global';

export interface EntityResolutionMatch {
  source_entity: string;
  source_entity_id: string;
  source_type: string;
  historical_entity_id: string | null;
  historical_label: string | null;
  historical_type: string | null;
  match_status: 'confirmed' | 'possible' | 'no_match';
  confidence: number;
  matched_by: string[];
  matching_evidence: string;
  provenance: string;
}

export interface ResolutionSummary {
  confirmed_matches: number;
  possible_matches: number;
  no_matches: number;
  connected_historical_entities: number;
  connected_historical_cases: number;
  total_historical_nodes_added: number;
}

export interface ApiNodeProperties {
  name?: string;
  label?: string;
  alias?: string;
  riskScore?: number;
  risk_score?: number;
  risk_tier?: string;
  riskTier?: string;
  degreeCentrality?: number;
  degree_centrality?: number;
  betweennessCentrality?: number;
  betweenness_centrality?: number;
  community_id?: string | number;
  community?: string | number;
  gang?: string;
  is_important?: boolean;
  important?: boolean;
  connectedCases?: string[];
  connected_cases?: string[];
  knownAssociates?: string[];
  known_associates?: string[];
  aiSummary?: string;
  ai_summary?: string;
  provenance?: 'current_fir' | 'historical_database' | 'entity_resolution';
  is_current_fir?: boolean;
  is_historical?: boolean;
  match_status?: 'confirmed' | 'possible' | 'no_match';
  historical_match?: EntityResolutionMatch;
  crime_type?: string;
  case_date?: string;
  location?: string;
  address?: string;
  age?: number;
  [key: string]: any;
}

export interface ApiNode {
  id: string;
  type: EntityType | string;
  label: string;
  properties?: ApiNodeProperties;
  // Computed / merged client fields
  community_id?: string | number;
  is_important?: boolean;
  degreeCentrality?: number;
  betweennessCentrality?: number;
  riskScore?: number;
  riskTier?: string;
  provenance?: 'current_fir' | 'historical_database' | 'entity_resolution';
  is_current_fir?: boolean;
  is_historical?: boolean;
  match_status?: 'confirmed' | 'possible' | 'no_match';
  historical_match?: EntityResolutionMatch;
  crime_type?: string;
  case_date?: string;
  location?: string;
  address?: string;
  age?: number;
}

export interface ApiEdge {
  id?: string;
  source: string;
  target: string;
  relation: string;
  weight: number;
  reason: string;
  provenance?: 'current_fir' | 'historical_database' | 'entity_resolution';
  is_historical?: boolean;
  is_bridge?: boolean;
  match_status?: 'confirmed' | 'possible' | 'no_match';
  matched_by?: string[];
}

export interface GraphResponse {
  nodes: ApiNode[];
  edges: ApiEdge[];
  resolution_summary?: ResolutionSummary;
  resolutions?: EntityResolutionMatch[];
}

export interface ConnectedGraphResponse {
  document_id: string;
  mode: string;
  depth: number;
  resolutions: EntityResolutionMatch[];
  resolution_summary: ResolutionSummary;
  graph: {
    nodes: any[];
    edges: any[];
    analytics_summary?: any;
  };
}

export interface SuspectNodeDetails {
  id: string;
  name: string;
  riskScore: number;
  riskTier?: string;
  degreeCentrality: number;
  betweennessCentrality: number;
  connectedCases: string[];
  knownAssociates: string[];
  aiSummary: string;
  gang?: string;
  alias?: string;
  community_id?: string | number;
  keyRiskDrivers?: string[];
  shapExplanation?: any;
  provenance?: string;
  is_current_fir?: boolean;
  is_historical?: boolean;
  match_status?: string;
  historical_match?: EntityResolutionMatch;
  crime_type?: string;
  case_date?: string;
  location?: string;
  address?: string;
  age?: number;
}

export interface AnalyzeResponse {
  nodes?: ApiNode[];
  edges?: ApiEdge[];
  important_nodes?: (ApiNode | SuspectNodeDetails | string)[];
  top_risk_suspects?: SuspectNodeDetails[];
  communities?: Array<{
    id: string | number;
    name?: string;
    members?: string[];
    color?: string;
  }>;
  [key: string]: any;
}
