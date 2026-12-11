import { apiClient } from './client';

export interface ExtractedEntityResponse {
  id: string;
  name: string;
  type: string;
  aliases: string[];
  mentions_count: number;
  evidence_snippets?: string[];
}

export interface ExtractedRelationshipResponse {
  source: string;
  target: string;
  source_name: string;
  target_name: string;
  type: string;
  confidence: number;
  evidence: string;
  trigger_keyword?: string;
}

export interface FirUploadApiResponse {
  document_id: string;
  document_name: string;
  status: 'success' | 'scanned_ocr_required' | 'error';
  message?: string;
  raw_text_snippet?: string;
  entities_count: number;
  relationships_count: number;
  graph: {
    nodes: any[];
    edges: any[];
    analytics_summary: {
      total_nodes: number;
      total_edges: number;
      communities_count: number;
      density: number;
    };
  };
}

export async function uploadFirFile(
  file?: File,
  rawText?: string,
  title?: string
): Promise<FirUploadApiResponse> {
  const formData = new FormData();
  if (file) {
    formData.append('file', file);
  }
  if (rawText) {
    formData.append('raw_text', rawText);
  }
  if (title) {
    formData.append('document_title', title);
  }

  const response = await apiClient.post<FirUploadApiResponse>('/api/fir/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data;
}

export async function fetchFirGraph(documentId: string): Promise<FirUploadApiResponse> {
  const response = await apiClient.get<FirUploadApiResponse>(`/api/fir/${encodeURIComponent(documentId)}/graph`);
  return response.data;
}

export async function fetchConnectedFirGraph(
  documentId: string,
  depth: number = 1
): Promise<{
  document_id: string;
  mode: string;
  depth: number;
  resolutions: any[];
  resolution_summary: any;
  graph: {
    nodes: any[];
    edges: any[];
  };
}> {
  const response = await apiClient.get(`/api/fir/${encodeURIComponent(documentId)}/connected-graph`, {
    params: { depth },
  });
  return response.data;
}

export async function listFirDocuments(): Promise<Array<{
  document_id: string;
  document_name: string;
  entities_count: number;
  relationships_count: number;
  status: string;
}>> {
  const response = await apiClient.get('/api/fir/documents');
  return response.data;
}

export async function explainEntityShap(nodeData: any) {
  const response = await apiClient.post('/api/fir/explain-entity', nodeData);
  return response.data;
}

