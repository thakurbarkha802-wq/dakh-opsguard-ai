from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class DepartmentModel(Base):
    __tablename__ = "departments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    active_queue_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    color: Mapped[str] = mapped_column(String(20), default="#7C3AED", nullable=False)

    tickets: Mapped[list["TicketModel"]] = relationship("TicketModel", back_populates="department_rel")


class TicketModel(Base):
    __tablename__ = "tickets"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    subtitle: Mapped[str] = mapped_column(String(255), nullable=False)
    full_description: Mapped[str] = mapped_column(Text, nullable=False)
    student_complaint: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    priority: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    department_name: Mapped[str] = mapped_column(
        String(100), ForeignKey("departments.name"), nullable=False, index=True
    )
    sla: Mapped[str] = mapped_column(String(32), nullable=False)
    sla_state: Mapped[str] = mapped_column(String(20), nullable=False)
    confidence: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    student_name: Mapped[str] = mapped_column(String(120), nullable=False)
    student_id: Mapped[str] = mapped_column(String(40), nullable=False)
    cohort: Mapped[str] = mapped_column(String(60), nullable=False)
    submitted_via: Mapped[str] = mapped_column(String(60), nullable=False)
    attachment: Mapped[str | None] = mapped_column(String(255), nullable=True)
    ai_classification: Mapped[str] = mapped_column(String(255), nullable=False)
    ai_summary: Mapped[str] = mapped_column(Text, nullable=False)
    risk_explanation: Mapped[str] = mapped_column(Text, nullable=False)
    risk_indicators_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    missing_evidence: Mapped[str] = mapped_column(Text, nullable=False)
    what_ai_detected: Mapped[str] = mapped_column(Text, nullable=False)
    supporting_evidence: Mapped[str] = mapped_column(Text, nullable=False)
    reason_for_priority: Mapped[str] = mapped_column(Text, nullable=False)
    alternative_classification: Mapped[str] = mapped_column(String(255), nullable=False)
    suggested_resolution: Mapped[str] = mapped_column(Text, nullable=False)
    suggested_next_steps_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    human_review_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    policy_refs_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    workspace_tag: Mapped[str] = mapped_column(String(120), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    department_rel: Mapped["DepartmentModel"] = relationship("DepartmentModel", back_populates="tickets")


class PolicyModel(Base):
    __tablename__ = "policies"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    doc_type: Mapped[str] = mapped_column(String(40), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    version: Mapped[str] = mapped_column(String(20), nullable=False)
    updated: Mapped[str] = mapped_column(String(40), nullable=False)
    verification: Mapped[str] = mapped_column(String(40), nullable=False)
    indexed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    total_pages: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    default_page: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    pages_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")


class PolicyChunkModel(Base):
    __tablename__ = "policy_chunks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    doc_id: Mapped[str] = mapped_column(String(32), ForeignKey("policies.id"), nullable=False, index=True)
    doc_name: Mapped[str] = mapped_column(String(255), nullable=False)
    page: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    chunk_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    approved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    text: Mapped[str] = mapped_column(Text, nullable=False)


class AuditLogModel(Base):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    timestamp: Mapped[str] = mapped_column(String(64), nullable=False)
    ticket_id: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    action: Mapped[str] = mapped_column(String(60), nullable=False)
    actor: Mapped[str] = mapped_column(String(120), nullable=False)
    details: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )
