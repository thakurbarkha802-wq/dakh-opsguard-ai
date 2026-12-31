import json
from sqlalchemy.orm import Session
from app.ai.rag import index_policy_pages
from app.database import Base, engine
from app.models import AuditLogModel, DepartmentModel, PolicyModel, TicketModel

SEED_DEPARTMENTS = [
    {"name": "Infrastructure Ops", "active_queue_count": 38, "color": "#7C3AED"},
    {"name": "Academic Review", "active_queue_count": 31, "color": "#22D3EE"},
    {"name": "Identity & Access", "active_queue_count": 28, "color": "#D2BBFF"},
    {"name": "Registrar & Records", "active_queue_count": 24, "color": "#6B7694"},
    {"name": "Mentor Operations", "active_queue_count": 21, "color": "#475569"},
    {"name": "Curriculum Support", "active_queue_count": 14, "color": "#10B981"},
]

SEED_TICKETS = [
    {
        "id": "OPS-4821",
        "title": "Internship submission portal unavailable",
        "subtitle": "34 students impacted • 502 upload timeout",
        "full_description": "Cohort-wide internship submission portal is returning HTTP 502 Bad Gateway on final PDF upload for Cohort 2026-B ahead of the 11:00 UTC deadline.",
        "student_complaint": "I have been trying to upload my final internship placement PDF for the past 20 minutes and the portal keeps returning a 502 Bad Gateway error. The cohort deadline is at 11:00 UTC today and several classmates are seeing the same error.",
        "category": "Platform Access",
        "priority": "Critical",
        "department_name": "Infrastructure Ops",
        "sla": "00h 42m",
        "sla_state": "critical",
        "confidence": 96,
        "status": "Human Review",
        "student_name": "Aarav Mehta",
        "student_id": "STU-90412",
        "cohort": "Cohort 2026-B",
        "submitted_via": "Web Portal",
        "attachment": "upload_error_screenshot.png",
        "ai_classification": "P1 — Portal Outage / Submission Blocker",
        "ai_summary": "34 correlated student reports received in the last 25 minutes targeting the internship upload endpoint. Pattern indicates an upstream gateway timeout affecting Cohort 2026-B ahead of a hard submission deadline.",
        "risk_explanation": "Cohort-wide internship deadline in 4h; 34 students affected by 502 gateway timeout on the submission upload endpoint.",
        "risk_indicators": ["Cohort deadline in <4h", "34 students impacted", "Active HTTP 502 spike"],
        "missing_evidence": "Browser HAR trace and student edge region ID were not included in the submission form.",
        "what_ai_detected": 'HTTP 502 error signature + "cohort deadline" + 34 clustered tickets in 25m window.',
        "supporting_evidence": "Matched Demo_Incident_Runbook.pdf (p. 14) P1 threshold (>10 students, <4h deadline).",
        "reason_for_priority": "Imminent cohort submission deadline prevents waiting for standard triage SLA.",
        "alternative_classification": "P2 — Regional Edge Cache Degradation (18%)",
        "suggested_resolution": "Verify upload gateway health, route traffic to fallback bucket, and issue 24h cohort deadline extension notice.",
        "suggested_next_steps": [
            "Verify upload gateway health in Infrastructure Ops.",
            "Route traffic to fallback S3 bucket.",
            "Upon human approval, issue 24h cohort deadline extension notice.",
        ],
        "human_review_note": "Human Review Required — Cohort Impact > 25 students",
        "workspace_tag": "Critical • Human Review",
        "policy_refs": [
            {
                "docId": "DEMO-DOC-01",
                "docName": "Demo_Incident_Runbook.pdf",
                "page": 14,
                "section": "3.2",
                "relevance": 94,
                "excerpt": "When a submission endpoint returns 5xx errors within 4 hours of a cohort-wide deadline and affects more than 10 students, classify as P1 and escalate to Infrastructure Ops with a fallback bucket check.",
            },
            {
                "docId": "DEMO-DOC-02",
                "docName": "Demo_Academic_SLA_Guide.pdf",
                "page": 5,
                "section": "1.8",
                "relevance": 81,
                "excerpt": "Cohort deadline extensions exceeding 12 hours require explicit Operations Lead sign-off before student notifications are dispatched.",
            },
        ],
    },
    {
        "id": "OPS-4804",
        "title": "Student account access problem",
        "subtitle": "Expired hardware MFA token lockout",
        "full_description": "Student is locked out of SSO and LMS after hardware MFA token desynchronisation during exam week.",
        "student_complaint": "My hardware MFA key stopped generating valid codes this morning and I cannot sign in to view my lab assessment.",
        "category": "Identity & SSO",
        "priority": "Critical",
        "department_name": "Identity & Access",
        "sla": "00h 28m",
        "sla_state": "critical",
        "confidence": 74,
        "status": "Escalated",
        "student_name": "Liam O'Connor",
        "student_id": "STU-88210",
        "cohort": "Cohort 2026-A",
        "submitted_via": "Email Intake",
        "attachment": None,
        "ai_classification": "P1 — Identity Lockout / MFA Reset",
        "ai_summary": "Single-student SSO lockout caused by expired hardware MFA token. Low confidence due to pending draft status on MFA bypass policy.",
        "risk_explanation": "Student unable to access active assessment portal; SLA window under 30 minutes.",
        "risk_indicators": ["<30m SLA remaining", "Policy in draft status"],
        "missing_evidence": "Government ID verification check not yet attached.",
        "what_ai_detected": "MFA token lockout + assessment access blocked.",
        "supporting_evidence": "Partial match to Demo_MFA_Bypass_Draft.pdf (unapproved draft).",
        "reason_for_priority": "Active assessment window requires rapid identity verification.",
        "alternative_classification": "P2 — Standard SSO Reset (26%)",
        "suggested_resolution": "Verify student identity via secondary channel and issue temporary 24h MFA bypass code.",
        "suggested_next_steps": [
            "Confirm student identity via registrar callback.",
            "Issue temporary MFA bypass token.",
            "Schedule hardware token replacement.",
        ],
        "human_review_note": "Low Confidence (74%) — Draft policy only",
        "workspace_tag": "Missing Policy • Low Conf.",
        "policy_refs": [
            {
                "docId": "DEMO-DOC-04",
                "docName": "Demo_MFA_Bypass_Draft.pdf",
                "page": 3,
                "section": "2.1",
                "relevance": 74,
                "excerpt": "Draft procedure: Temporary MFA bypass codes may only be issued after dual-channel identity verification by Identity & Access.",
            }
        ],
    },
    {
        "id": "OPS-4819",
        "title": "Project review pending",
        "subtitle": "Capstone evaluation overdue 36h",
        "full_description": "Capstone project evaluation has exceeded the 48-hour grading SLA by 36 hours, blocking student progression.",
        "student_complaint": 'I submitted my capstone project 3.5 days ago and it still shows "Awaiting Reviewer Assignment".',
        "category": "Evaluation",
        "priority": "High",
        "department_name": "Academic Review",
        "sla": "01h 35m",
        "sla_state": "warning",
        "confidence": 91,
        "status": "Awaiting Sign-off",
        "student_name": "Sofia Lindqvist",
        "student_id": "STU-91004",
        "cohort": "Cohort 2026-B",
        "submitted_via": "Web Portal",
        "attachment": None,
        "ai_classification": "P2 — Academic Evaluation SLA Breach",
        "ai_summary": "Capstone submission unreviewed for 84 hours total, exceeding the 48h academic SLA target.",
        "risk_explanation": "Student progression milestone blocked; requires immediate assignment to backup evaluator.",
        "risk_indicators": ["36h overdue", "Progression blocker"],
        "missing_evidence": "Original evaluator availability status not synced.",
        "what_ai_detected": "Capstone evaluation + >48h elapsed since submission.",
        "supporting_evidence": "Matched Demo_Academic_SLA_Guide.pdf (p. 5) evaluation escalation rule.",
        "reason_for_priority": "Overdue evaluation impacts cohort graduation readiness.",
        "alternative_classification": "P3 — Routine Queue Delay (9%)",
        "suggested_resolution": "Reassign capstone submission to on-call Academic Review evaluator with 4h turnaround.",
        "suggested_next_steps": [
            "Reassign to backup evaluator pool.",
            "Notify student of updated review window.",
        ],
        "human_review_note": "Awaiting Sign-off — Reassignment confirmation",
        "workspace_tag": "High • SLA Watch",
        "policy_refs": [
            {
                "docId": "DEMO-DOC-02",
                "docName": "Demo_Academic_SLA_Guide.pdf",
                "page": 5,
                "section": "2.4",
                "relevance": 91,
                "excerpt": "Capstone evaluations exceeding 48 hours without reviewer assignment must be escalated to the Academic Review backup pool.",
            }
        ],
    },
    {
        "id": "OPS-4812",
        "title": "Mentor scheduling conflict",
        "subtitle": "Double-booked sprint review session",
        "full_description": "Two student pods were assigned the same mentor slot for mandatory sprint review due to timezone DST shift.",
        "student_complaint": "Our pod calendar invite overlaps with another cohort pod for our sprint review with Mentor R. Kapoor.",
        "category": "Mentorship",
        "priority": "High",
        "department_name": "Mentor Operations",
        "sla": "01h 50m",
        "sla_state": "warning",
        "confidence": 78,
        "status": "Human Review",
        "student_name": "Maya Chen",
        "student_id": "STU-89543",
        "cohort": "Cohort 2026-B",
        "submitted_via": "Slack Bridge",
        "attachment": None,
        "ai_classification": "P2 — Mentorship Calendar Collision",
        "ai_summary": "Double-booked sprint review detected across two pods; confidence below 80% because no formal mentorship rescheduling SOP is indexed.",
        "risk_explanation": "Mandatory sprint review starts in under 2 hours with conflicting calendar bookings.",
        "risk_indicators": ["<2h to session", "No indexed mentorship SOP"],
        "missing_evidence": "Mentor calendar availability for alternate slots.",
        "what_ai_detected": "Double-booked session + sprint review + mentor conflict.",
        "supporting_evidence": "No verified policy document found in demo corpus.",
        "reason_for_priority": "Session begins within 2 hours.",
        "alternative_classification": "P3 — Calendar Sync Glitch (22%)",
        "suggested_resolution": "Assign secondary mentor to Pod B or split 60-minute slot into two 30-minute reviews.",
        "suggested_next_steps": [
            "Check backup mentor roster.",
            "Send updated calendar invite to affected pod.",
        ],
        "human_review_note": "Missing Policy — Manual review required",
        "workspace_tag": "Missing Policy • Review",
        "policy_refs": [],
    },
    {
        "id": "OPS-4815",
        "title": "Certificate information correction",
        "subtitle": "Legal name spelling mismatch on PDF",
        "full_description": "Graduating student requests correction of middle name spelling on issued completion certificate PDF.",
        "student_complaint": "My completion certificate spells my middle name with an extra letter compared to my passport.",
        "category": "Credentials",
        "priority": "Medium",
        "department_name": "Registrar & Records",
        "sla": "04h 18m",
        "sla_state": "normal",
        "confidence": 94,
        "status": "Auto-Matched",
        "student_name": "Daniel Okafor",
        "student_id": "STU-87419",
        "cohort": "Cohort 2025-C",
        "submitted_via": "Web Portal",
        "attachment": "passport_redacted.pdf",
        "ai_classification": "P3 — Credential Name Amendment",
        "ai_summary": "Standard registrar name amendment request with supporting redacted ID attached.",
        "risk_explanation": "Low operational urgency; clear SOP match in Registrar & Records.",
        "risk_indicators": ["Standard SLA"],
        "missing_evidence": "None — redacted ID attachment present.",
        "what_ai_detected": "Certificate spelling mismatch + attached ID verification.",
        "supporting_evidence": "Matched Demo_Registrar_SOP.pdf (p. 8) credential reissue workflow.",
        "reason_for_priority": "Non-blocking credential correction within 24h SLA.",
        "alternative_classification": "P4 — General Inquiry (6%)",
        "suggested_resolution": "Verify spelling against student record and regenerate signed PDF certificate.",
        "suggested_next_steps": [
            "Confirm legal name in Registrar portal.",
            "Reissue signed PDF and archive previous serial.",
        ],
        "human_review_note": None,
        "workspace_tag": "Medium • Policy Matched",
        "policy_refs": [
            {
                "docId": "DEMO-DOC-03",
                "docName": "Demo_Registrar_SOP.pdf",
                "page": 8,
                "section": "4.1",
                "relevance": 94,
                "excerpt": "Credential name corrections accompanied by verified ID may be reissued by Registrar & Records within 1 business day.",
            }
        ],
    },
    {
        "id": "OPS-4808",
        "title": "Learning resource access issue",
        "subtitle": "Week 6 lab dataset entitlement synced",
        "full_description": "Student reported missing access to Week 6 lab dataset; entitlement sync completed automatically.",
        "student_complaint": "I cannot open the Week 6 dataset repository in the learning workspace.",
        "category": "LMS Content",
        "priority": "Low",
        "department_name": "Curriculum Support",
        "sla": "09h 12m",
        "sla_state": "normal",
        "confidence": 97,
        "status": "Resolved",
        "student_name": "Priya Nair",
        "student_id": "STU-90118",
        "cohort": "Cohort 2026-B",
        "submitted_via": "Web Portal",
        "attachment": None,
        "ai_classification": "P4 — LMS Entitlement Sync",
        "ai_summary": "Entitlement lag resolved after scheduled LMS role sync; verified against Curriculum handbook.",
        "risk_explanation": "No remaining impact; entitlement confirmed active.",
        "risk_indicators": ["Resolved"],
        "missing_evidence": "None.",
        "what_ai_detected": "Lab dataset access + Week 6 module entitlement.",
        "supporting_evidence": "Matched Demo_LMS_Entitlements.pdf (p. 2).",
        "reason_for_priority": "Single-user content access outside exam window.",
        "alternative_classification": "P3 — Broken Link (3%)",
        "suggested_resolution": "Confirm student can access dataset and close ticket.",
        "suggested_next_steps": ["Close ticket with automated confirmation."],
        "human_review_note": None,
        "workspace_tag": "Low • Resolved",
        "policy_refs": [
            {
                "docId": "DEMO-DOC-05",
                "docName": "Demo_LMS_Entitlements.pdf",
                "page": 2,
                "section": "1.2",
                "relevance": 97,
                "excerpt": "Cohort module entitlements sync every 15 minutes; Curriculum Support should verify role propagation before manual override.",
            }
        ],
    },
]

SEED_POLICIES = [
    {
        "id": "DEMO-DOC-01",
        "name": "Demo_Incident_Runbook.pdf",
        "doc_type": "Runbook",
        "category": "Incident Ops",
        "version": "v2.4",
        "updated": "Dec 18, 2026",
        "verification": "Verified",
        "indexed": True,
        "total_pages": 24,
        "default_page": 14,
        "pages": [
            {
                "pageNumber": 13,
                "section": "3.1",
                "beforeText": "3.0 Operational Escalation Thresholds: All incoming platform incidents are scored by cohort impact and deadline proximity.",
                "highlightedPassage": "3.1 Gateway Monitoring: Operations teams must monitor submission upload endpoints during active cohort windows and maintain a warm fallback storage bucket.",
                "afterText": "Alerts exceeding 5% 5xx rate trigger automatic triage clustering.",
            },
            {
                "pageNumber": 14,
                "section": "3.2",
                "beforeText": "3.1 Gateway Monitoring: Operations teams must monitor submission upload endpoints during active cohort windows.",
                "highlightedPassage": "3.2 Cohort Deadline Outage Escalation: When a submission endpoint returns 5xx errors within 4 hours of a cohort-wide deadline and affects more than 10 students, classify as P1 and escalate to Infrastructure Ops with a fallback bucket check.",
                "afterText": "3.3 Post-Incident Review: Any P1 escalation requires an Audit History entry within 24 hours of resolution.",
            },
            {
                "pageNumber": 15,
                "section": "3.4",
                "beforeText": "3.3 Post-Incident Review: Any P1 escalation requires an Audit History entry within 24 hours of resolution.",
                "highlightedPassage": "3.4 Student Communication: Cohort-wide deadline extensions must be approved by the Operations Lead prior to broadcast.",
                "afterText": "Templates are maintained in the Registrar & Records portal.",
            },
        ],
    },
    {
        "id": "DEMO-DOC-02",
        "name": "Demo_Academic_SLA_Guide.pdf",
        "doc_type": "SLA Guide",
        "category": "Academic Review",
        "version": "v1.9",
        "updated": "Dec 12, 2026",
        "verification": "Verified",
        "indexed": True,
        "total_pages": 12,
        "default_page": 5,
        "pages": [
            {
                "pageNumber": 5,
                "section": "1.8",
                "beforeText": "1.7 Standard Review Windows: Project submissions are targeted for 48-hour evaluation.",
                "highlightedPassage": "1.8 Cohort deadline extensions exceeding 12 hours require explicit Operations Lead sign-off before student notifications are dispatched.",
                "afterText": "2.4 Capstone evaluations exceeding 48 hours without reviewer assignment must be escalated to the Academic Review backup pool.",
            }
        ],
    },
    {
        "id": "DEMO-DOC-03",
        "name": "Demo_Registrar_SOP.pdf",
        "doc_type": "SOP",
        "category": "Registrar & Records",
        "version": "v3.1",
        "updated": "Nov 28, 2026",
        "verification": "Verified",
        "indexed": True,
        "total_pages": 16,
        "default_page": 8,
        "pages": [
            {
                "pageNumber": 8,
                "section": "4.1",
                "beforeText": "4.0 Credential Amendments: Requests for legal name updates require identity verification.",
                "highlightedPassage": "4.1 Credential name corrections accompanied by verified ID may be reissued by Registrar & Records within 1 business day.",
                "afterText": "4.2 Previous certificate serial numbers must be marked superseded in the registry.",
            }
        ],
    },
    {
        "id": "DEMO-DOC-04",
        "name": "Demo_MFA_Bypass_Draft.pdf",
        "doc_type": "SOP",
        "category": "Identity & Access",
        "version": "v0.8",
        "updated": "Dec 29, 2026",
        "verification": "Awaiting Approval",
        "indexed": False,
        "total_pages": 6,
        "default_page": 3,
        "pages": [
            {
                "pageNumber": 3,
                "section": "2.1",
                "beforeText": "DRAFT — Pending Security Sign-off.",
                "highlightedPassage": "2.1 Temporary MFA bypass codes may only be issued after dual-channel identity verification by Identity & Access.",
                "afterText": "Bypass tokens expire automatically after 24 hours.",
            }
        ],
    },
    {
        "id": "DEMO-DOC-05",
        "name": "Demo_LMS_Entitlements.pdf",
        "doc_type": "Handbook",
        "category": "Curriculum",
        "version": "v1.0",
        "updated": "Dec 22, 2026",
        "verification": "Unverified",
        "indexed": False,
        "total_pages": 9,
        "default_page": 2,
        "pages": [
            {
                "pageNumber": 2,
                "section": "1.2",
                "beforeText": "1.1 Role Provisioning: Cohort enrollments map to LMS lab groups.",
                "highlightedPassage": "1.2 Cohort module entitlements sync every 15 minutes; Curriculum Support should verify role propagation before manual override.",
                "afterText": "1.3 Contact Infrastructure Ops if sync latency exceeds 60 minutes.",
            }
        ],
    },
    {
        "id": "DEMO-DOC-06",
        "name": "Demo_Legacy_Escalation_2024.pdf",
        "doc_type": "Runbook",
        "category": "Incident Ops",
        "version": "v1.2",
        "updated": "Mar 14, 2025",
        "verification": "Outdated",
        "indexed": False,
        "total_pages": 18,
        "default_page": 1,
        "pages": [
            {
                "pageNumber": 1,
                "section": "1.0",
                "beforeText": "ARCHIVED — Superseded by Demo_Incident_Runbook.pdf v2.4.",
                "highlightedPassage": "1.0 Legacy escalation matrix retained for historical audit reference only. Do not use for active triage.",
                "afterText": "Refer to DEMO-DOC-01 for current P1/P2 thresholds.",
            }
        ],
    },
]

SEED_AUDIT_LOGS = [
    {
        "id": "AUD-1042",
        "timestamp": "2026-12-30 20:42 UTC",
        "ticket_id": "OPS-4808",
        "action": "Approved & Routed",
        "actor": "Elena Vance (Ops Lead)",
        "details": "Confirmed LMS entitlement sync and closed ticket per DEMO-DOC-05.",
    },
    {
        "id": "AUD-1041",
        "timestamp": "2026-12-30 19:55 UTC",
        "ticket_id": "OPS-4804",
        "action": "Info Requested",
        "actor": "Elena Vance (Ops Lead)",
        "details": "Requested secondary ID verification prior to MFA bypass.",
    },
]


def init_db_and_seed(db: Session, create_tables: bool = True) -> None:
    """Create tables if needed and seed synthetic demo records idempotently."""
    if create_tables:
        Base.metadata.create_all(bind=engine)

    for dept in SEED_DEPARTMENTS:
        if not db.query(DepartmentModel).filter_by(name=dept["name"]).first():
            db.add(DepartmentModel(**dept))
    db.flush()

    for t in SEED_TICKETS:
        if not db.query(TicketModel).filter_by(id=t["id"]).first():
            db.add(
                TicketModel(
                    id=t["id"],
                    title=t["title"],
                    subtitle=t["subtitle"],
                    full_description=t["full_description"],
                    student_complaint=t["student_complaint"],
                    category=t["category"],
                    priority=t["priority"],
                    department_name=t["department_name"],
                    sla=t["sla"],
                    sla_state=t["sla_state"],
                    confidence=t["confidence"],
                    status=t["status"],
                    student_name=t["student_name"],
                    student_id=t["student_id"],
                    cohort=t["cohort"],
                    submitted_via=t["submitted_via"],
                    attachment=t["attachment"],
                    ai_classification=t["ai_classification"],
                    ai_summary=t["ai_summary"],
                    risk_explanation=t["risk_explanation"],
                    risk_indicators_json=json.dumps(t["risk_indicators"]),
                    missing_evidence=t["missing_evidence"],
                    what_ai_detected=t["what_ai_detected"],
                    supporting_evidence=t["supporting_evidence"],
                    reason_for_priority=t["reason_for_priority"],
                    alternative_classification=t["alternative_classification"],
                    suggested_resolution=t["suggested_resolution"],
                    suggested_next_steps_json=json.dumps(t["suggested_next_steps"]),
                    human_review_note=t["human_review_note"],
                    policy_refs_json=json.dumps(t["policy_refs"]),
                    workspace_tag=t["workspace_tag"],
                )
            )

    for p in SEED_POLICIES:
        if not db.query(PolicyModel).filter_by(id=p["id"]).first():
            db.add(
                PolicyModel(
                    id=p["id"],
                    name=p["name"],
                    doc_type=p["doc_type"],
                    category=p["category"],
                    version=p["version"],
                    updated=p["updated"],
                    verification=p["verification"],
                    indexed=p["indexed"],
                    total_pages=p["total_pages"],
                    default_page=p["default_page"],
                    pages_json=json.dumps(p["pages"]),
                )
            )
        db.flush()
        page_tuples = [
            (
                pg["pageNumber"],
                f"{pg['beforeText']} {pg['highlightedPassage']} {pg['afterText']}",
            )
            for pg in p["pages"]
        ]
        index_policy_pages(
            db,
            doc_id=p["id"],
            doc_name=p["name"],
            pages=page_tuples,
            approved=(p["verification"] == "Verified"),
        )

    for a in SEED_AUDIT_LOGS:
        if not db.query(AuditLogModel).filter_by(id=a["id"]).first():
            db.add(AuditLogModel(**a))

    db.commit()
