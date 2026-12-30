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
};
