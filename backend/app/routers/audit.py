from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import AuditLogModel
from app.schemas import AuditEntrySchema, AuditListResponse

router = APIRouter(prefix="/audit-logs", tags=["audit"])


@router.get("", response_model=AuditListResponse)
def list_audit_logs(
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
) -> AuditListResponse:
    rows = (
        db.query(AuditLogModel)
        .order_by(AuditLogModel.created_at.desc(), AuditLogModel.id.desc())
        .limit(limit)
        .all()
    )
    items = [
        AuditEntrySchema(
            id=r.id,
            timestamp=r.timestamp,
            ticketId=r.ticket_id,
            action=r.action,
            actor=r.actor,
            details=r.details,
        )
        for r in rows
    ]
    return AuditListResponse(count=len(items), auditLogs=items)
