import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { AuditEntry, Department, PolicyDocument, Priority, Ticket, TicketStatus } from '../types/opsguard';

interface OpsGuardContextValue {
  tickets: Ticket[];
  departments: Department[];
  policies: PolicyDocument[];
  auditLog: AuditEntry[];
  loading: boolean;
  apiError: string | null;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  refreshAll: () => Promise<void>;
  updateTicketStatus: (
    ticketId: string,
    status: TicketStatus,
    note?: string,
    actionLabel?: string
  ) => Promise<Ticket>;
  updateTicketPriority: (ticketId: string, priority: Priority, note?: string) => Promise<void>;
  assignTicketDepartment: (ticketId: string, department: string, note?: string) => Promise<void>;
  bulkAssignDepartment: (ticketIds: string[], department: string) => Promise<void>;
  addDemoPolicy: (
    name: string,
    category: string,
    docType: PolicyDocument['docType'],
    passage: string
  ) => Promise<void>;
  runSimulatedTriage: () => Promise<string>;
}

const OpsGuardContext = createContext<OpsGuardContextValue | undefined>(undefined);

export function OpsGuardProvider({ children }: { children: React.ReactNode }) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [policies, setPolicies] = useState<PolicyDocument[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');

  const refreshAuditLogs = useCallback(async () => {
    const res = await apiClient.getAuditLogs();
    setAuditLog(res.auditLogs);
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ticketsRes, policiesRes, auditRes] = await Promise.all([
        apiClient.getTickets(),
        apiClient.getPolicies(),
        apiClient.getAuditLogs(),
      ]);
      setTickets(ticketsRes.tickets);
      setDepartments(ticketsRes.departments);
      setPolicies(policiesRes.policies);
      setAuditLog(auditRes.auditLogs);
      setApiError(null);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? `Backend API unavailable: ${err.message}`
          : 'Backend API unavailable.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const replaceTicket = (updated: Ticket) => {
    setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const updateTicketStatus = async (
    ticketId: string,
    status: TicketStatus,
    note?: string,
    actionLabel?: string
  ): Promise<Ticket> => {
    const updated = await apiClient.updateStatus(ticketId, status, note, actionLabel);
    replaceTicket(updated);
    if (!updated.alreadyApproved) {
      await refreshAuditLogs();
    }
    return updated;
  };

  const updateTicketPriority = async (ticketId: string, priority: Priority, note?: string) => {
    const updated = await apiClient.updatePriority(ticketId, priority, note);
    replaceTicket(updated);
    await refreshAuditLogs();
  };

  const assignTicketDepartment = async (
    ticketId: string,
    department: string,
    note?: string
  ) => {
    const updated = await apiClient.assignDepartment(ticketId, department, note);
    replaceTicket(updated);
    await refreshAuditLogs();
  };

  const bulkAssignDepartment = async (ticketIds: string[], department: string) => {
    const res = await apiClient.bulkAssignDepartment(ticketIds, department);
    const updatedMap = new Map(res.tickets.map((t) => [t.id, t]));
    setTickets((prev) => prev.map((t) => updatedMap.get(t.id) ?? t));
    await refreshAuditLogs();
  };

  const addDemoPolicy = async (
    name: string,
    category: string,
    docType: PolicyDocument['docType'],
    passage: string
  ) => {
    const created = await apiClient.createPolicy(name, category, docType, passage);
    setPolicies((prev) => [created, ...prev]);
    await refreshAuditLogs();
  };

  const runSimulatedTriage = async () => {
    const entry = await apiClient.runTriage();
    setAuditLog((prev) => [entry, ...prev]);
    return entry.details;
  };

  return (
    <OpsGuardContext.Provider
      value={{
        tickets,
        departments,
        policies,
        auditLog,
        loading,
        apiError,
        globalSearch,
        setGlobalSearch,
        refreshAll,
        updateTicketStatus,
        updateTicketPriority,
        assignTicketDepartment,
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
