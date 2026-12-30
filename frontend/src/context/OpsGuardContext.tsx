import React, { createContext, useContext, useState } from 'react';
import { DEMO_POLICIES, DEMO_TICKETS, INITIAL_AUDIT_LOG } from '../data/demoData';
import { AuditEntry, PolicyDocument, Ticket, TicketStatus } from '../types/opsguard';

interface OpsGuardContextValue {
  tickets: Ticket[];
  policies: PolicyDocument[];
  auditLog: AuditEntry[];
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  updateTicketStatus: (
    ticketId: string,
    status: TicketStatus,
    note?: string,
    actionLabel?: AuditEntry['action']
  ) => void;
  bulkAssignDepartment: (ticketIds: string[], department: string) => void;
  addDemoPolicy: (name: string, category: string, docType: PolicyDocument['docType'], passage: string) => void;
  runSimulatedTriage: () => string;
}

const OpsGuardContext = createContext<OpsGuardContextValue | undefined>(undefined);

export function OpsGuardProvider({ children }: { children: React.ReactNode }) {
  const [tickets, setTickets] = useState<Ticket[]>(DEMO_TICKETS);
  const [policies, setPolicies] = useState<PolicyDocument[]>(DEMO_POLICIES);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(INITIAL_AUDIT_LOG);
  const [globalSearch, setGlobalSearch] = useState('');

  const addAudit = (ticketId: string, action: AuditEntry['action'], details: string) => {
    const entry: AuditEntry = {
      id: `AUD-${1043 + auditLog.length}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC',
      ticketId,
      action,
      actor: 'Elena Vance (Ops Lead)',
      details,
    };
    setAuditLog((prev) => [entry, ...prev]);
  };

  const updateTicketStatus = (
    ticketId: string,
    status: TicketStatus,
    note?: string,
    actionLabel: AuditEntry['action'] = 'Approved & Routed'
  ) => {
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status,
              humanReviewNote: note ? `${status} — ${note}` : status,
            }
          : t
      )
    );
    addAudit(ticketId, actionLabel, note || `Status updated to ${status} in demo session.`);
  };

  const bulkAssignDepartment = (ticketIds: string[], department: string) => {
    setTickets((prev) =>
      prev.map((t) => (ticketIds.includes(t.id) ? { ...t, department } : t))
    );
    addAudit(ticketIds.join(', '), 'Bulk Assigned', `Assigned ${ticketIds.length} ticket(s) to ${department}.`);
  };

  const addDemoPolicy = (
    name: string,
    category: string,
    docType: PolicyDocument['docType'],
    passage: string
  ) => {
    const newId = `DEMO-DOC-0${policies.length + 1}`;
    const newDoc: PolicyDocument = {
      id: newId,
      name: name.endsWith('.pdf') ? name : `${name}.pdf`,
      docType,
      category,
      version: 'v0.1',
      updated: 'Dec 30, 2026',
      verification: 'Awaiting Approval',
      indexed: false,
      totalPages: 1,
      defaultPage: 1,
      pages: [
        {
          pageNumber: 1,
          section: '1.1',
          beforeText: 'Synthetic demo policy uploaded in current browser session.',
          highlightedPassage: passage,
          afterText: 'Awaiting Operations Lead verification before AI indexing.',
        },
      ],
    };
    setPolicies((prev) => [newDoc, ...prev]);
  };

  const runSimulatedTriage = () => {
    addAudit('QUEUE', 'AI Triage Run', 'Simulated AI triage pass completed on 6 synthetic demo tickets.');
    return 'Simulated AI triage pass completed on 6 synthetic demo cases.';
  };

  return (
    <OpsGuardContext.Provider
      value={{
        tickets,
        policies,
        auditLog,
        globalSearch,
        setGlobalSearch,
        updateTicketStatus,
        bulkAssignDepartment,
        addDemoPolicy,
        runSimulatedTriage,
      }}
    >
      {children}
    </OpsGuardContext.Provider>
  );
}

export function useOpsGuard() {
  const ctx = useContext(OpsGuardContext);
  if (!ctx) throw new Error('useOpsGuard must be used within OpsGuardProvider');
  return ctx;
}
