import json
from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import AuditLogModel, PolicyModel
from app.schemas import CreatePolicyRequest, PoliciesListResponse, PolicyDocumentSchema

router = APIRouter(prefix="/policies", tags=["policies"])


def _serialize_policy(p: PolicyModel) -> PolicyDocumentSchema:
    return PolicyDocumentSchema(
        id=p.id,
        name=p.name,
        docType=p.doc_type,  # type: ignore[arg-type]
        category=p.category,
        version=p.version,
        updated=p.updated,
        verification=p.verification,  # type: ignore[arg-type]
        indexed=p.indexed,
        totalPages=p.total_pages,
        defaultPage=p.default_page,
        pages=json.loads(p.pages_json),
    )


@router.get("", response_model=PoliciesListResponse)
def list_policies(db: Session = Depends(get_db)) -> PoliciesListResponse:
    rows = db.query(PolicyModel).all()
    policies = [_serialize_policy(p) for p in rows]
    return PoliciesListResponse(count=len(policies), policies=policies)


@router.post("", response_model=PolicyDocumentSchema, status_code=status.HTTP_201_CREATED)
def create_demo_policy(
    payload: CreatePolicyRequest,
    db: Session = Depends(get_db),
) -> PolicyDocumentSchema:
    existing_count = db.query(PolicyModel).count()
    new_id = f"DEMO-DOC-{existing_count + 1:02d}"
    while db.query(PolicyModel).filter(PolicyModel.id == new_id).first():
        new_id = f"DEMO-DOC-{uuid4().hex[:4].upper()}"

    filename = payload.name.strip()
    if not filename.endswith(".pdf"):
        filename = f"{filename}.pdf"

    pages = [
        {
            "pageNumber": 1,
            "section": "1.1",
            "beforeText": "Synthetic demo policy persisted in SQLite.",
            "highlightedPassage": payload.passage.strip(),
            "afterText": "Awaiting Operations Lead verification before AI indexing.",
        }
    ]
    now = datetime.now(timezone.utc)
    policy = PolicyModel(
        id=new_id,
        name=filename,
        doc_type=payload.docType,
        category=payload.category.strip(),
        version="v0.1",
        updated=now.strftime("%b %d, %Y"),
        verification="Awaiting Approval",
        indexed=False,
        total_pages=1,
        default_page=1,
        pages_json=json.dumps(pages),
    )
    db.add(policy)
    db.add(
        AuditLogModel(
            id=f"AUD-{uuid4().hex[:6].upper()}",
            timestamp=now.strftime("%Y-%m-%d %H:%M UTC"),
            ticket_id=new_id,
            action="Policy Uploaded",
            actor=payload.actor,
            details=f"Added synthetic demo policy '{filename}' ({payload.category}).",
            created_at=now,
        )
    )
    db.commit()
    db.refresh(policy)
    return _serialize_policy(policy)
