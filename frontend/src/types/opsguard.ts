export type Priority = 'Critical' | 'High' | 'Medium' | 'Low';

export type TicketStatus =
  | 'Human Review'
  | 'Awaiting Sign-off'
  | 'Auto-Matched'
  | 'Escalated'
  | 'Resolved'
  | 'Approved & Routed'
  | 'Overridden'
  | 'Info Requested';

export type SlaState = 'critical' | 'warning' | 'normal';

export type VerificationStatus = 'Verified' | 'Awaiting Approval' | 'Unverified' | 'Outdated';

export interface PolicyReference {
  docId: string;
  docName: string;
  page: number;
  section: string;
  relevance: number;
  excerpt: string;
}

export interface Ticket {
  id: string;
  title: string;
  subtitle: string;
  fullDescription: string;
  studentComplaint: string;
  category: string;
  priority: Priority;
  department: string;
  sla: string;
  slaState: SlaState;
  confidence: number;
  status: TicketStatus;
  studentName: string;
  studentId: string;
  cohort: string;
  submittedVia: string;
  attachment?: string;
  aiClassification: string;
  aiSummary: string;
  riskExplanation: string;
  riskIndicators: string[];
  missingEvidence: string;
  whatAiDetected: string;
  supportingEvidence: string;
  reasonForPriority: string;
  alternativeClassification: string;
  suggestedResolution: string;
  suggestedNextSteps: string[];
  humanReviewNote?: string;
  policyRefs: PolicyReference[];
  workspaceTag: string;
}

export interface PolicyPage {
  pageNumber: number;
  section: string;
  beforeText: string;
  highlightedPassage: string;
  afterText: string;
}

export interface PolicyDocument {
  id: string;
  name: string;
  docType: 'Runbook' | 'SLA Guide' | 'SOP' | 'Handbook';
  category: string;
  version: string;
  updated: string;
  verification: VerificationStatus;
  indexed: boolean;
  totalPages: number;
  defaultPage: number;
  pages: PolicyPage[];
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  ticketId: string;
  action: 'Approved & Routed' | 'Overridden' | 'Info Requested' | 'Bulk Assigned' | 'AI Triage Run';
  actor: string;
  details: string;
}
