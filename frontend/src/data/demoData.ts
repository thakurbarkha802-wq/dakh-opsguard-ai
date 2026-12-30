import { AuditEntry, PolicyDocument, Ticket } from '../types/opsguard';

export const DEMO_TICKETS: Ticket[] = [
  {
    id: 'OPS-4821',
    title: 'Internship submission portal unavailable',
    subtitle: '34 students impacted • 502 upload timeout',
    fullDescription:
      'Cohort-wide internship submission portal is returning HTTP 502 Bad Gateway on final PDF upload for Cohort 2026-B ahead of the 11:00 UTC deadline.',
    studentComplaint:
      'I have been trying to upload my final internship placement PDF for the past 20 minutes and the portal keeps returning a 502 Bad Gateway error. The cohort deadline is at 11:00 UTC today and several classmates are seeing the same error.',
    category: 'Platform Access',
    priority: 'Critical',
    department: 'Infrastructure Ops',
    sla: '00h 42m',
    slaState: 'critical',
    confidence: 96,
    status: 'Human Review',
    studentName: 'Aarav Mehta',
    studentId: 'STU-90412',
    cohort: 'Cohort 2026-B',
    submittedVia: 'Web Portal',
    attachment: 'upload_error_screenshot.png',
    aiClassification: 'P1 — Portal Outage / Submission Blocker',
    aiSummary:
      '34 correlated student reports received in the last 25 minutes targeting the internship upload endpoint. Pattern indicates an upstream gateway timeout affecting Cohort 2026-B ahead of a hard submission deadline.',
    riskExplanation:
      'Cohort-wide internship deadline in 4h; 34 students affected by 502 gateway timeout on the submission upload endpoint.',
    riskIndicators: ['Cohort deadline in <4h', '34 students impacted', 'Active HTTP 502 spike'],
    missingEvidence: 'Browser HAR trace and student edge region ID were not included in the submission form.',
    whatAiDetected: 'HTTP 502 error signature + "cohort deadline" + 34 clustered tickets in 25m window.',
    supportingEvidence: 'Matched Demo_Incident_Runbook.pdf (p. 14) P1 threshold (>10 students, <4h deadline).',
    reasonForPriority: 'Imminent cohort submission deadline prevents waiting for standard triage SLA.',
    alternativeClassification: 'P2 — Regional Edge Cache Degradation (18%)',
    suggestedResolution:
      'Verify upload gateway health, route traffic to fallback bucket, and issue 24h cohort deadline extension notice.',
    suggestedNextSteps: [
      'Verify upload gateway health in Infrastructure Ops.',
      'Route traffic to fallback S3 bucket.',
      'Upon human approval, issue 24h cohort deadline extension notice.',
    ],
    humanReviewNote: 'Human Review Required — Cohort Impact > 25 students',
    workspaceTag: 'Critical • Human Review',
    policyRefs: [
      {
        docId: 'DEMO-DOC-01',
        docName: 'Demo_Incident_Runbook.pdf',
        page: 14,
        section: '3.2',
        relevance: 94,
        excerpt:
          'When a submission endpoint returns 5xx errors within 4 hours of a cohort-wide deadline and affects more than 10 students, classify as P1 and escalate to Infrastructure Ops with a fallback bucket check.',
      },
      {
        docId: 'DEMO-DOC-02',
        docName: 'Demo_Academic_SLA_Guide.pdf',
        page: 5,
        section: '1.8',
        relevance: 81,
        excerpt:
          'Cohort deadline extensions exceeding 12 hours require explicit Operations Lead sign-off before student notifications are dispatched.',
      },
    ],
  },
  {
    id: 'OPS-4804',
    title: 'Student account access problem',
    subtitle: 'Expired hardware MFA token lockout',
    fullDescription:
      'Student is locked out of SSO and LMS after hardware MFA token desynchronisation during exam week.',
    studentComplaint:
      'My hardware MFA key stopped generating valid codes this morning and I cannot sign in to view my lab assessment.',
    category: 'Identity & SSO',
    priority: 'Critical',
    department: 'Identity & Access',
    sla: '00h 28m',
    slaState: 'critical',
    confidence: 74,
    status: 'Escalated',
    studentName: "Liam O'Connor",
    studentId: 'STU-88210',
    cohort: 'Cohort 2026-A',
    submittedVia: 'Email Intake',
    aiClassification: 'P1 — Identity Lockout / MFA Reset',
    aiSummary:
      'Single-student SSO lockout caused by expired hardware MFA token. Low confidence due to pending draft status on MFA bypass policy.',
    riskExplanation:
      'Student unable to access active assessment portal; SLA window under 30 minutes.',
    riskIndicators: ['<30m SLA remaining', 'Policy in draft status'],
    missingEvidence: 'Government ID verification check not yet attached.',
    whatAiDetected: 'MFA token lockout + assessment access blocked.',
    supportingEvidence: 'Partial match to Demo_MFA_Bypass_Draft.pdf (unapproved draft).',
    reasonForPriority: 'Active assessment window requires rapid identity verification.',
    alternativeClassification: 'P2 — Standard SSO Reset (26%)',
    suggestedResolution:
      'Verify student identity via secondary channel and issue temporary 24h MFA bypass code.',
    suggestedNextSteps: [
      'Confirm student identity via registrar callback.',
      'Issue temporary MFA bypass token.',
      'Schedule hardware token replacement.',
    ],
    humanReviewNote: 'Low Confidence (74%) — Draft policy only',
    workspaceTag: 'Missing Policy • Low Conf.',
    policyRefs: [
      {
        docId: 'DEMO-DOC-04',
        docName: 'Demo_MFA_Bypass_Draft.pdf',
        page: 3,
        section: '2.1',
        relevance: 74,
        excerpt:
          'Draft procedure: Temporary MFA bypass codes may only be issued after dual-channel identity verification by Identity & Access.',
      },
    ],
  },
  {
    id: 'OPS-4819',
    title: 'Project review pending',
    subtitle: 'Capstone evaluation overdue 36h',
    fullDescription:
      'Capstone project evaluation has exceeded the 48-hour grading SLA by 36 hours, blocking student progression.',
    studentComplaint:
      'I submitted my capstone project 3.5 days ago and it still shows "Awaiting Reviewer Assignment".',
    category: 'Evaluation',
    priority: 'High',
    department: 'Academic Review',
    sla: '01h 35m',
    slaState: 'warning',
    confidence: 91,
    status: 'Awaiting Sign-off',
    studentName: 'Sofia Lindqvist',
    studentId: 'STU-91004',
    cohort: 'Cohort 2026-B',
    submittedVia: 'Web Portal',
    aiClassification: 'P2 — Academic Evaluation SLA Breach',
    aiSummary:
      'Capstone submission unreviewed for 84 hours total, exceeding the 48h academic SLA target.',
    riskExplanation:
      'Student progression milestone blocked; requires immediate assignment to backup evaluator.',
    riskIndicators: ['36h overdue', 'Progression blocker'],
    missingEvidence: 'Original evaluator availability status not synced.',
    whatAiDetected: 'Capstone evaluation + >48h elapsed since submission.',
    supportingEvidence: 'Matched Demo_Academic_SLA_Guide.pdf (p. 5) evaluation escalation rule.',
    reasonForPriority: 'Overdue evaluation impacts cohort graduation readiness.',
    alternativeClassification: 'P3 — Routine Queue Delay (9%)',
    suggestedResolution:
      'Reassign capstone submission to on-call Academic Review evaluator with 4h turnaround.',
    suggestedNextSteps: [
      'Reassign to backup evaluator pool.',
      'Notify student of updated review window.',
    ],
    humanReviewNote: 'Awaiting Sign-off — Reassignment confirmation',
    workspaceTag: 'High • SLA Watch',
    policyRefs: [
      {
        docId: 'DEMO-DOC-02',
        docName: 'Demo_Academic_SLA_Guide.pdf',
        page: 5,
        section: '2.4',
        relevance: 91,
        excerpt:
          'Capstone evaluations exceeding 48 hours without reviewer assignment must be escalated to the Academic Review backup pool.',
      },
    ],
  },
  {
    id: 'OPS-4812',
    title: 'Mentor scheduling conflict',
    subtitle: 'Double-booked sprint review session',
    fullDescription:
      'Two student pods were assigned the same mentor slot for mandatory sprint review due to timezone DST shift.',
    studentComplaint:
      'Our pod calendar invite overlaps with another cohort pod for our sprint review with Mentor R. Kapoor.',
    category: 'Mentorship',
    priority: 'High',
    department: 'Mentor Operations',
    sla: '01h 50m',
    slaState: 'warning',
    confidence: 78,
    status: 'Human Review',
    studentName: 'Maya Chen',
    studentId: 'STU-89543',
    cohort: 'Cohort 2026-B',
    submittedVia: 'Slack Bridge',
    aiClassification: 'P2 — Mentorship Calendar Collision',
    aiSummary:
      'Double-booked sprint review detected across two pods; confidence below 80% because no formal mentorship rescheduling SOP is indexed.',
    riskExplanation:
      'Mandatory sprint review starts in under 2 hours with conflicting calendar bookings.',
    riskIndicators: ['<2h to session', 'No indexed mentorship SOP'],
    missingEvidence: 'Mentor calendar availability for alternate slots.',
    whatAiDetected: 'Double-booked session + sprint review + mentor conflict.',
    supportingEvidence: 'No verified policy document found in demo corpus.',
    reasonForPriority: 'Session begins within 2 hours.',
    alternativeClassification: 'P3 — Calendar Sync Glitch (22%)',
    suggestedResolution:
      'Assign secondary mentor to Pod B or split 60-minute slot into two 30-minute reviews.',
    suggestedNextSteps: [
      'Check backup mentor roster.',
      'Send updated calendar invite to affected pod.',
    ],
    humanReviewNote: 'Missing Policy — Manual review required',
    workspaceTag: 'Missing Policy • Review',
    policyRefs: [],
  },
  {
    id: 'OPS-4815',
    title: 'Certificate information correction',
    subtitle: 'Legal name spelling mismatch on PDF',
    fullDescription:
      'Graduating student requests correction of middle name spelling on issued completion certificate PDF.',
    studentComplaint:
      'My completion certificate spells my middle name with an extra letter compared to my passport.',
    category: 'Credentials',
    priority: 'Medium',
    department: 'Registrar & Records',
    sla: '04h 18m',
    slaState: 'normal',
    confidence: 94,
    status: 'Auto-Matched',
    studentName: 'Daniel Okafor',
    studentId: 'STU-87419',
    cohort: 'Cohort 2025-C',
    submittedVia: 'Web Portal',
    attachment: 'passport_redacted.pdf',
    aiClassification: 'P3 — Credential Name Amendment',
    aiSummary:
      'Standard registrar name amendment request with supporting redacted ID attached.',
    riskExplanation:
      'Low operational urgency; clear SOP match in Registrar & Records.',
    riskIndicators: ['Standard SLA'],
    missingEvidence: 'None — redacted ID attachment present.',
    whatAiDetected: 'Certificate spelling mismatch + attached ID verification.',
    supportingEvidence: 'Matched Demo_Registrar_SOP.pdf (p. 8) credential reissue workflow.',
    reasonForPriority: 'Non-blocking credential correction within 24h SLA.',
    alternativeClassification: 'P4 — General Inquiry (6%)',
    suggestedResolution:
      'Verify spelling against student record and regenerate signed PDF certificate.',
    suggestedNextSteps: [
      'Confirm legal name in Registrar portal.',
      'Reissue signed PDF and archive previous serial.',
    ],
    workspaceTag: 'Medium • Policy Matched',
    policyRefs: [
      {
        docId: 'DEMO-DOC-03',
        docName: 'Demo_Registrar_SOP.pdf',
        page: 8,
        section: '4.1',
        relevance: 94,
        excerpt:
          'Credential name corrections accompanied by verified ID may be reissued by Registrar & Records within 1 business day.',
      },
    ],
  },
  {
    id: 'OPS-4808',
    title: 'Learning resource access issue',
    subtitle: 'Week 6 lab dataset entitlement synced',
    fullDescription:
      'Student reported missing access to Week 6 lab dataset; entitlement sync completed automatically.',
    studentComplaint:
      'I cannot open the Week 6 dataset repository in the learning workspace.',
    category: 'LMS Content',
    priority: 'Low',
    department: 'Curriculum Support',
    sla: '09h 12m',
    slaState: 'normal',
    confidence: 97,
    status: 'Resolved',
    studentName: 'Priya Nair',
    studentId: 'STU-90118',
    cohort: 'Cohort 2026-B',
    submittedVia: 'Web Portal',
    aiClassification: 'P4 — LMS Entitlement Sync',
    aiSummary:
      'Entitlement lag resolved after scheduled LMS role sync; verified against Curriculum handbook.',
    riskExplanation: 'No remaining impact; entitlement confirmed active.',
    riskIndicators: ['Resolved'],
    missingEvidence: 'None.',
    whatAiDetected: 'Lab dataset access + Week 6 module entitlement.',
    supportingEvidence: 'Matched Demo_LMS_Entitlements.pdf (p. 2).',
    reasonForPriority: 'Single-user content access outside exam window.',
    alternativeClassification: 'P3 — Broken Link (3%)',
    suggestedResolution: 'Confirm student can access dataset and close ticket.',
    suggestedNextSteps: ['Close ticket with automated confirmation.'],
    workspaceTag: 'Low • Resolved',
    policyRefs: [
      {
        docId: 'DEMO-DOC-05',
        docName: 'Demo_LMS_Entitlements.pdf',
        page: 2,
        section: '1.2',
        relevance: 97,
        excerpt:
          'Cohort module entitlements sync every 15 minutes; Curriculum Support should verify role propagation before manual override.',
      },
    ],
  },
];

export const DEMO_POLICIES: PolicyDocument[] = [
  {
    id: 'DEMO-DOC-01',
    name: 'Demo_Incident_Runbook.pdf',
    docType: 'Runbook',
    category: 'Incident Ops',
    version: 'v2.4',
    updated: 'Dec 18, 2026',
    verification: 'Verified',
    indexed: true,
    totalPages: 24,
    defaultPage: 14,
    pages: [
      {
        pageNumber: 13,
        section: '3.1',
        beforeText: '3.0 Operational Escalation Thresholds: All incoming platform incidents are scored by cohort impact and deadline proximity.',
        highlightedPassage:
          '3.1 Gateway Monitoring: Operations teams must monitor submission upload endpoints during active cohort windows and maintain a warm fallback storage bucket.',
        afterText: 'Alerts exceeding 5% 5xx rate trigger automatic triage clustering.',
      },
      {
        pageNumber: 14,
        section: '3.2',
        beforeText:
          '3.1 Gateway Monitoring: Operations teams must monitor submission upload endpoints during active cohort windows.',
        highlightedPassage:
          '3.2 Cohort Deadline Outage Escalation: When a submission endpoint returns 5xx errors within 4 hours of a cohort-wide deadline and affects more than 10 students, classify as P1 and escalate to Infrastructure Ops with a fallback bucket check.',
        afterText:
          '3.3 Post-Incident Review: Any P1 escalation requires an Audit History entry within 24 hours of resolution.',
      },
      {
        pageNumber: 15,
        section: '3.4',
        beforeText: '3.3 Post-Incident Review: Any P1 escalation requires an Audit History entry within 24 hours of resolution.',
        highlightedPassage:
          '3.4 Student Communication: Cohort-wide deadline extensions must be approved by the Operations Lead prior to broadcast.',
        afterText: 'Templates are maintained in the Registrar & Records portal.',
      },
    ],
  },
  {
    id: 'DEMO-DOC-02',
    name: 'Demo_Academic_SLA_Guide.pdf',
    docType: 'SLA Guide',
    category: 'Academic Review',
    version: 'v1.9',
    updated: 'Dec 12, 2026',
    verification: 'Verified',
    indexed: true,
    totalPages: 12,
    defaultPage: 5,
    pages: [
      {
        pageNumber: 5,
        section: '1.8',
        beforeText: '1.7 Standard Review Windows: Project submissions are targeted for 48-hour evaluation.',
        highlightedPassage:
          '1.8 Cohort deadline extensions exceeding 12 hours require explicit Operations Lead sign-off before student notifications are dispatched.',
        afterText: '2.4 Capstone evaluations exceeding 48 hours without reviewer assignment must be escalated to the Academic Review backup pool.',
      },
    ],
  },
  {
    id: 'DEMO-DOC-03',
    name: 'Demo_Registrar_SOP.pdf',
    docType: 'SOP',
    category: 'Registrar & Records',
    version: 'v3.1',
    updated: 'Nov 28, 2026',
    verification: 'Verified',
    indexed: true,
    totalPages: 16,
    defaultPage: 8,
    pages: [
      {
        pageNumber: 8,
        section: '4.1',
        beforeText: '4.0 Credential Amendments: Requests for legal name updates require identity verification.',
        highlightedPassage:
          '4.1 Credential name corrections accompanied by verified ID may be reissued by Registrar & Records within 1 business day.',
        afterText: '4.2 Previous certificate serial numbers must be marked superseded in the registry.',
      },
    ],
  },
  {
    id: 'DEMO-DOC-04',
    name: 'Demo_MFA_Bypass_Draft.pdf',
    docType: 'SOP',
    category: 'Identity & Access',
    version: 'v0.8',
    updated: 'Dec 29, 2026',
    verification: 'Awaiting Approval',
    indexed: false,
    totalPages: 6,
    defaultPage: 3,
    pages: [
      {
        pageNumber: 3,
        section: '2.1',
        beforeText: 'DRAFT — Pending Security Sign-off.',
        highlightedPassage:
          '2.1 Temporary MFA bypass codes may only be issued after dual-channel identity verification by Identity & Access.',
        afterText: 'Bypass tokens expire automatically after 24 hours.',
      },
    ],
  },
  {
    id: 'DEMO-DOC-05',
    name: 'Demo_LMS_Entitlements.pdf',
    docType: 'Handbook',
    category: 'Curriculum',
    version: 'v1.0',
    updated: 'Dec 22, 2026',
    verification: 'Unverified',
    indexed: false,
    totalPages: 9,
    defaultPage: 2,
    pages: [
      {
        pageNumber: 2,
        section: '1.2',
        beforeText: '1.1 Role Provisioning: Cohort enrollments map to LMS lab groups.',
        highlightedPassage:
          '1.2 Cohort module entitlements sync every 15 minutes; Curriculum Support should verify role propagation before manual override.',
        afterText: '1.3 Contact Infrastructure Ops if sync latency exceeds 60 minutes.',
      },
    ],
  },
  {
    id: 'DEMO-DOC-06',
    name: 'Demo_Legacy_Escalation_2024.pdf',
    docType: 'Runbook',
    category: 'Incident Ops',
    version: 'v1.2',
    updated: 'Mar 14, 2025',
    verification: 'Outdated',
    indexed: false,
    totalPages: 18,
    defaultPage: 1,
    pages: [
      {
        pageNumber: 1,
        section: '1.0',
        beforeText: 'ARCHIVED — Superseded by Demo_Incident_Runbook.pdf v2.4.',
        highlightedPassage:
          '1.0 Legacy escalation matrix retained for historical audit reference only. Do not use for active triage.',
        afterText: 'Refer to DEMO-DOC-01 for current P1/P2 thresholds.',
      },
    ],
  },
];

export const REQUEST_VOLUME_DATA = [
  { day: 'Mon', count: 172, highlight: false },
  { day: 'Tue', count: 194, highlight: false },
  { day: 'Wed', count: 186, highlight: false },
  { day: 'Thu', count: 228, highlight: true },
  { day: 'Fri', count: 248, highlight: true },
  { day: 'Sat', count: 136, highlight: false },
  { day: 'Sun', count: 120, highlight: false },
];

export const DEPARTMENT_WORKLOAD_DATA = [
  { name: 'Infrastructure Ops', count: 38, color: '#7C3AED' },
  { name: 'Academic Review', count: 31, color: '#22D3EE' },
  { name: 'Identity & Access', count: 28, color: '#D2BBFF' },
  { name: 'Registrar & Records', count: 24, color: '#6B7694' },
  { name: 'Mentor & Curriculum', count: 21, color: '#475569' },
];

export const INITIAL_AUDIT_LOG: AuditEntry[] = [
  {
    id: 'AUD-1042',
    timestamp: '2026-12-30 20:42 UTC',
    ticketId: 'OPS-4808',
    action: 'Approved & Routed',
    actor: 'Elena Vance (Ops Lead)',
    details: 'Confirmed LMS entitlement sync and closed ticket per DEMO-DOC-05.',
  },
  {
    id: 'AUD-1041',
    timestamp: '2026-12-30 19:55 UTC',
    ticketId: 'OPS-4804',
    action: 'Info Requested',
    actor: 'Elena Vance (Ops Lead)',
    details: 'Requested secondary ID verification prior to MFA bypass.',
  },
];
