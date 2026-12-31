import json
from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import AuditLogModel, DepartmentModel, TicketModel
from app.schemas import (
    AssignDepartmentRequest,
    AuditEntrySchema,
    BulkAssignRequest,
    BulkAssignResponse,
    DepartmentSchema,
    TicketSchema,
    TicketsListResponse,
    UpdatePriorityRequest,
    UpdateStatusRequest,
)

router = APIRouter(prefix="/tickets", tags=["tickets"])


def _serialize_ticket(
    t: TicketModel,
    already_approved: bool = False,
    status_message: str | None = None,
) -> TicketSchema:
    return TicketSchema(
        id=t.id,
        title=t.title,
        subtitle=t.subtitle,
        fullDescription=t.full_description,
        studentComplaint=t.student_complaint,
        category=t.category,
        priority=t.priority,  # type: ignore[arg-type]
        department=t.department_name,
        sla=t.sla,
        slaState=t.sla_state,  # type: ignore[arg-type]
        confidence=t.confidence,
        status=t.status,  # type: ignore[arg-type]
        studentName=t.student_name,
        studentId=t.student_id,
        cohort=t.cohort,
        submittedVia=t.submitted_via,
        attachment=t.attachment,
        aiClassification=t.ai_classification,
        aiSummary=t.ai_summary,
        riskExplanation=t.risk_explanation,
        riskIndicators=json.loads(t.risk_indicators_json),
        missingEvidence=t.missing_evidence,
        whatAiDetected=t.what_ai_detected,
        supportingEvidence=t.supporting_evidence,
        reasonForPriority=t.reason_for_priority,
        alternativeClassification=t.alternative_classification,
        suggestedResolution=t.suggested_resolution,
        suggestedNextSteps=json.loads(t.suggested_next_steps_json),
        humanReviewNote=t.human_review_note,
        policyRefs=json.loads(t.policy_refs_json),
        workspaceTag=t.workspace_tag,
        alreadyApproved=already_approved,
        statusMessage=status_message,
    )


def _create_audit_log(
    db: Session,
    ticket_id: str,
    action: str,
    actor: str,
    details: str,
) -> AuditLogModel:
    now = datetime.now(timezone.utc)
    entry = AuditLogModel(
        id=f"AUD-{uuid4().hex[:6].upper()}",
        timestamp=now.strftime("%Y-%m-%d %H:%M UTC"),
        ticket_id=ticket_id,
        action=action,
        actor=actor,
        details=details,
        created_at=now,
    )
    db.add(entry)
    return entry


@router.get("", response_model=TicketsListResponse)
def list_tickets(
    priority: str | None = Query(default=None),
    department: str | None = Query(default=None),
    ticket_status: str | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> TicketsListResponse:
    query = db.query(TicketModel)
    if priority and priority != "All":
        query = query.filter(TicketModel.priority == priority)
    if department and department != "All":
        query = query.filter(TicketModel.department_name == department)
    if ticket_status and ticket_status != "All":
        query = query.filter(TicketModel.status == ticket_status)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                TicketModel.id.ilike(pattern),
                TicketModel.title.ilike(pattern),
                TicketModel.student_name.ilike(pattern),
                TicketModel.department_name.ilike(pattern),
                TicketModel.category.ilike(pattern),
            )
        )

    tickets = [_serialize_ticket(t) for t in query.all()]
    departments = [
        DepartmentSchema(
            id=d.id,
            name=d.name,
            activeQueueCount=d.active_queue_count,
            color=d.color,
        )
        for d in db.query(DepartmentModel).order_by(DepartmentModel.id).all()
    ]
    return TicketsListResponse(count=len(tickets), tickets=tickets, departments=departments)


@router.patch("/{ticket_id}/priority", response_model=TicketSchema)
def update_ticket_priority(
    ticket_id: str,
    payload: UpdatePriorityRequest,
    db: Session = Depends(get_db),
) -> TicketSchema:
    ticket = db.query(TicketModel).filter(TicketModel.id == ticket_id).first()
    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticket '{ticket_id}' not found.",
        )

    old_priority = ticket.priority
    ticket.priority = payload.priority
    details = payload.note or f"Priority changed from {old_priority} to {payload.priority}."
    _create_audit_log(
        db,
        ticket_id=ticket.id,
        action="Priority Updated",
        actor=payload.actor,
        details=details,
    )
    db.commit()
    db.refresh(ticket)
    return _serialize_ticket(ticket)


@router.patch("/{ticket_id}/department", response_model=TicketSchema)
def assign_ticket_department(
    ticket_id: str,
    payload: AssignDepartmentRequest,
    db: Session = Depends(get_db),
) -> TicketSchema:
    ticket = db.query(TicketModel).filter(TicketModel.id == ticket_id).first()
    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticket '{ticket_id}' not found.",
        )

    dept = db.query(DepartmentModel).filter(DepartmentModel.name == payload.department).first()
    if not dept:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Department '{payload.department}' does not exist.",
        )

    old_dept = ticket.department_name
    ticket.department_name = dept.name
    details = payload.note or f"Department reassigned from {old_dept} to {dept.name}."
    _create_audit_log(
        db,
        ticket_id=ticket.id,
        action="Department Assigned",
        actor=payload.actor,
        details=details,
    )
    db.commit()
    db.refresh(ticket)
    return _serialize_ticket(ticket)


@router.patch("/{ticket_id}/status", response_model=TicketSchema)
def update_ticket_status(
    ticket_id: str,
    payload: UpdateStatusRequest,
    db: Session = Depends(get_db),
) -> TicketSchema:
    ticket = db.query(TicketModel).filter(TicketModel.id == ticket_id).first()
    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticket '{ticket_id}' not found.",
        )

    if ticket.status == "Approved & Routed" and payload.status == "Approved & Routed":
        return _serialize_ticket(
            ticket,
            already_approved=True,
            status_message=f"Ticket {ticket.id} is already approved and routed.",
        )

    old_status = ticket.status
    ticket.status = payload.status
    cleaned_note = payload.note.strip() if payload.note else ""
    if cleaned_note:
        ticket.human_review_note = f"{payload.status} — {cleaned_note}"
    else:
        ticket.human_review_note = payload.status

    action_label = payload.action or payload.status
    details = cleaned_note or f"Status updated from {old_status} to {payload.status}."
    _create_audit_log(
        db,
        ticket_id=ticket.id,
        action=action_label,
        actor=payload.actor,
        details=details,
    )
    db.commit()
    db.refresh(ticket)
    return _serialize_ticket(
        ticket,
        already_approved=False,
        status_message=(
            f"Ticket {ticket.id} approved and routed."
            if payload.status == "Approved & Routed"
            else f"Ticket {ticket.id} updated to {payload.status}."
        ),
    )


@router.post("/bulk-assign", response_model=BulkAssignResponse)
def bulk_assign_department(
    payload: BulkAssignRequest,
    db: Session = Depends(get_db),
) -> BulkAssignResponse:
    dept = db.query(DepartmentModel).filter(DepartmentModel.name == payload.department).first()
    if not dept:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Department '{payload.department}' does not exist.",
        )

    tickets = db.query(TicketModel).filter(TicketModel.id.in_(payload.ticketIds)).all()
    found_ids = {t.id for t in tickets}
    missing = [tid for tid in payload.ticketIds if tid not in found_ids]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticket(s) not found: {', '.join(missing)}",
        )

    for ticket in tickets:
        ticket.department_name = dept.name

    _create_audit_log(
        db,
        ticket_id=", ".join(payload.ticketIds),
        action="Bulk Assigned",
        actor=payload.actor,
        details=f"Assigned {len(tickets)} ticket(s) to {dept.name}.",
    )
    db.commit()
    for ticket in tickets:
        db.refresh(ticket)

    return BulkAssignResponse(
        updatedCount=len(tickets),
        department=dept.name,
        tickets=[_serialize_ticket(t) for t in tickets],
    )


@router.post("/triage-run", response_model=AuditEntrySchema)
def run_simulated_triage(db: Session = Depends(get_db)) -> AuditEntrySchema:
    count = db.query(TicketModel).count()
    entry = _create_audit_log(
        db,
        ticket_id="QUEUE",
        action="AI Triage Run",
        actor="Elena Vance (Ops Lead)",
        details=f"Simulated AI triage pass completed on {count} synthetic demo tickets.",
    )
    db.commit()
    db.refresh(entry)
    return AuditEntrySchema(
        id=entry.id,
        timestamp=entry.timestamp,
        ticketId=entry.ticket_id,
        action=entry.action,
        actor=entry.actor,
        details=entry.details,
    )
