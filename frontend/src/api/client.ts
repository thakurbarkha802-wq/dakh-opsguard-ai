import { AuditEntry, Department, PolicyDocument, Priority, Ticket, TicketStatus } from '../types/opsguard';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) detail = String(errBody.detail);
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(detail);
  }

  return res.json() as Promise<T>;
}

export interface TicketsPayload {
  disclaimer: string;
  count: number;
  tickets: Ticket[];
  departments: Department[];
}

export interface PoliciesPayload {
  disclaimer: string;
  count: number;
  policies: PolicyDocument[];
}

export interface AuditPayload {
  count: number;
  auditLogs: AuditEntry[];
}

export interface TermContribution {
  term: string;
  weight: number;
  direction: 'supporting' | 'opposing';
}

export interface AnalyzeTicketPayload {
  ticketId: string | null;
  inputText: string;
  classification: {
    predictedCategory: string;
    confidence: number;
    calibrated: boolean;
    lowConfidence: boolean;
    uncertaintyReason: string | null;
    topTerms: TermContribution[];
    explanation: string;
    classProbabilities: Record<string, number>;
    modelVersion: string;
  };
  priority: {
    recommendedPriority: Priority;
    score: number;
    contributingFeatures: Array<{ feature: string; points: number; reason: string }>;
    reasons: string[];
    warnings: string[];
  };
  routing: {
    predictedCategory: string;
    confidence: number;
    recommendedDepartment: string;
    rationale: string;
    alternativeDepartment: string | null;
    requiresOperatorApproval: boolean;
  };
  policyRetrieval: {
    insufficientEvidence: boolean;
    reason: string | null;
    approvedChunksSearched: number;
    passages: Array<{
      docId: string;
      docName: string;
      page: number;
      chunkIndex: number;
      relevanceScore: number;
      excerpt: string;
    }>;
  };
  llmSuggestion: {
    status: 'available' | 'unavailable';
    model: string | null;
    suggestion: string | null;
    message: string | null;
  };
}

export interface ModelInfoPayload {
  modelVersion: string;
  algorithm: string;
  trainedAt: string;
  artifactPath: string;
  metrics: {
    accuracy: number;
    precision_macro: number;
    recall_macro: number;
    f1_macro: number;
    calibrated: boolean;
    test_size: number;
    train_size: number;
    dataset_disclaimer: string;
  };
  ragApprovedChunks: number;
  ragUnapprovedChunks: number;
  geminiConfigured: boolean;
  geminiModel: string;
}

export const apiClient = {
  getTickets: () => request<TicketsPayload>('/tickets'),

  updatePriority: (ticketId: string, priority: Priority, note?: string) =>
    request<Ticket>(`/tickets/${encodeURIComponent(ticketId)}/priority`, {
      method: 'PATCH',
      body: JSON.stringify({ priority, note }),
    }),

  assignDepartment: (ticketId: string, department: string, note?: string) =>
    request<Ticket>(`/tickets/${encodeURIComponent(ticketId)}/department`, {
      method: 'PATCH',
      body: JSON.stringify({ department, note }),
    }),

  updateStatus: (ticketId: string, status: TicketStatus, note?: string, action?: string) =>
    request<Ticket>(`/tickets/${encodeURIComponent(ticketId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note, action }),
    }),

  bulkAssignDepartment: (ticketIds: string[], department: string) =>
    request<{ updatedCount: number; department: string; tickets: Ticket[] }>('/tickets/bulk-assign', {
      method: 'POST',
      body: JSON.stringify({ ticketIds, department }),
    }),

  runTriage: () =>
    request<AuditEntry>('/tickets/triage-run', {
      method: 'POST',
    }),

  getPolicies: () => request<PoliciesPayload>('/policies'),

  createPolicy: (
    name: string,
    category: string,
    docType: PolicyDocument['docType'],
    passage: string
  ) =>
    request<PolicyDocument>('/policies', {
      method: 'POST',
      body: JSON.stringify({ name, category, docType, passage }),
    }),

  getAuditLogs: () => request<AuditPayload>('/audit-logs'),

  analyzeTicket: (ticketId: string) =>
    request<AnalyzeTicketPayload>('/ai/analyze-ticket', {
      method: 'POST',
      body: JSON.stringify({ ticketId }),
    }),

  getModelInfo: () => request<ModelInfoPayload>('/ai/model-info'),

  ingestPolicyFile: async (file: File, category: string, docType: string) => {
    const form = new FormData();
    form.append('file', file);
    form.append('category', category);
    form.append('doc_type', docType);
    const res = await fetch(`${API_BASE}/ai/ingest-policy`, {
      method: 'POST',
      body: form,
    });
    if (!res.ok) {
      let detail = `Upload failed (${res.status})`;
      try {
        const body = await res.json();
        if (body?.detail) detail = String(body.detail);
      } catch {
        // ignore
      }
      throw new Error(detail);
    }
    return res.json() as Promise<{
      docId: string;
      name: string;
      verification: string;
      approvedForRag: boolean;
      pagesExtracted: number;
      chunksIndexed: number;
      message: string;
    }>;
  },
};
