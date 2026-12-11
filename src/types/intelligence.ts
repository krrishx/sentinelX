export type EntityType = 'person' | 'criminal' | 'case' | 'location' | 'vehicle' | 'gang';

export interface GraphAPIResponse {
  graph: {
    nodes: NetworkNode[];
    edges: NetworkEdge[];
  };
  important_nodes: Suspect[];
  communities: GangCluster[];
}

export type RelationType = 'involved_in' | 'associated_with' | 'same_location' | 'same_vehicle' | 'same_gang';

export interface NetworkNode {
  id: string;
  name: string;
  alias?: string;
  type: EntityType;
  riskScore: number; // 1 - 100
  riskTier?: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';
  category?: string;
  age?: number;
  gang?: string;
  community?: string;
  degreeCentrality: number;
  betweennessCentrality: number;
  connectedCasesCount: number;
  connectedPeopleCount: number;
  previousRecords?: string[];
  locationName?: string;
  vehiclePlate?: string;
  shapExplanation?: any;
  keyRiskDrivers?: string[];
  x?: number;
  y?: number;
}

export interface NetworkEdge {
  id: string;
  source: string;
  target: string;
  type: string;
  label: string;
  strength: number; // 0.1 to 1.0
  caseRef?: string;
  evidence?: string;
  confidence?: number;
}

export interface Suspect {
  id: string;
  rank: number;
  name: string;
  alias: string;
  riskScore: number;
  casesCount: number;
  connectionsCount: number;
  gang: string;
  status: 'ACTIVE' | 'SURVEILLANCE' | 'DETAINED' | 'MOST WANTED';
  networkImportance: number; // 0 - 100
  degreeCentrality: number;
  betweennessCentrality: number;
  connectedCases: string[];
  connectedPeople: string[];
  aiExplanation: string;
  avatarUrl?: string;
  lastKnownLocation: string;
  knownModusOperandi: string[];
}

export interface TimelineEvent {
  id: string;
  year: number;
  date: string;
  caseId: string;
  caseTitle: string;
  crimeType: string;
  location: string;
  suspectsInvolved: {
    id: string;
    name: string;
    alias: string;
    isRepeatOffender: boolean;
    appearanceCount: number;
  }[];
  summary: string;
  historicalConnectionNote?: string;
}

export interface GangCluster {
  id: string;
  name: string;
  codeName: string;
  membersCount: number;
  casesCount: number;
  locationsCount: number;
  riskScore: number;
  threatLevel: 'CRITICAL' | 'HIGH' | 'ELEVATED' | 'MODERATE';
  leader: string;
  primaryTerritory: string;
  keyActivities: string[];
  associatedGangs: { gangId: string; name: string; relation: 'ALLIED' | 'RIVAL' | 'SUPPLIER' }[];
}

export interface ExtractedEntity {
  id: string;
  type: EntityType;
  name: string;
  confidence: number;
  details: string;
}

export interface FirDocument {
  id: string;
  filename: string;
  fileSize: string;
  uploadDate: string;
  status: 'COMPLETED' | 'PROCESSING' | 'FAILED';
  currentStep: number;
  entitiesFound: {
    criminals: ExtractedEntity[];
    locations: ExtractedEntity[];
    vehicles: ExtractedEntity[];
    organizations: ExtractedEntity[];
    crimeTypes: ExtractedEntity[];
  };
}

export interface InvestigationReport {
  id: string;
  caseRef: string;
  title: string;
  generatedDate: string;
  classification: 'TOP SECRET' | 'CONFIDENTIAL' | 'RESTRICTED';
  executiveSummary: string;
  mainSuspects: { name: string; alias: string; role: string; riskScore: number }[];
  importantConnections: { entityA: string; entityB: string; connectionType: string; impact: string }[];
  suspiciousPatterns: string[];
  recommendedActions: string[];
}

export interface IntelligenceDataset {
  id: string;
  name: string;
  recordsCount: number;
  fileFormat: 'PDF/FIR' | 'CSV' | 'GRAPH_JSON' | 'EXCEL';
  lastUpdated: string;
  qualityScore: number;
  status: 'ACTIVE' | 'INDEXING' | 'ARCHIVED';
}
