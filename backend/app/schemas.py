from typing import Literal
from pydantic import BaseModel, Field

PriorityLiteral = Literal["Critical", "High", "Medium", "Low"]
SlaStateLiteral = Literal["critical", "warning", "normal"]
TicketStatusLiteral = Literal[
    "Human Review",
    "Awaiting Sign-off",
    "Auto-Matched",
    "Escalated",
    "Resolved",
    "Approved & Routed",
    "Overridden",
    "Info Requested",
]
VerificationLiteral = Literal["Verified", "Awaiting Approval", "Unverified", "Outdated"]
DocTypeLiteral = Literal["Runbook", "SLA Guide", "SOP", "Handbook"]


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"] = "ok"
    service: str
    environment: str
    database: Literal["connected", "error"] = "connected"
    persistence: str = "sqlite (synthetic demo data)"


class PolicyReferenceSchema(BaseModel):
    docId: str
    docName: str
    page: int
    section: str
    relevance: int
    excerpt: str


class TicketSchema(BaseModel):
    id: str
    title: str
    subtitle: str
    fullDescription: str
    studentComplaint: str
    category: str
    priority: PriorityLiteral
    department: str
    sla: str
    slaState: SlaStateLiteral
    confidence: int = Field(ge=0, le=100)
    status: TicketStatusLiteral
    studentName: str
    studentId: str
    cohort: str
    submittedVia: str
    attachment: str | None = None
    aiClassification: str
    aiSummary: str
    riskExplanation: str
    riskIndicators: list[str]
    missingEvidence: str
    whatAiDetected: str
    supportingEvidence: str
    reasonForPriority: str
    alternativeClassification: str
    suggestedResolution: str
    suggestedNextSteps: list[str]
    humanReviewNote: str | None = None
    policyRefs: list[PolicyReferenceSchema]
    workspaceTag: str
    alreadyApproved: bool = False
    statusMessage: str | None = None


class DepartmentSchema(BaseModel):
    id: int
    name: str
    activeQueueCount: int
    color: str


class TicketsListResponse(BaseModel):
    disclaimer: str = "Synthetic demonstration dataset only. Not official DAKH company data."
    count: int
    tickets: list[TicketSchema]
    departments: list[DepartmentSchema]


class UpdatePriorityRequest(BaseModel):
    priority: PriorityLiteral
    actor: str = Field(default="Elena Vance (Ops Lead)", min_length=1, max_length=120)
    note: str | None = Field(default=None, max_length=500)


class AssignDepartmentRequest(BaseModel):
    department: str = Field(min_length=1, max_length=100)
    actor: str = Field(default="Elena Vance (Ops Lead)", min_length=1, max_length=120)
    note: str | None = Field(default=None, max_length=500)


class UpdateStatusRequest(BaseModel):
    status: TicketStatusLiteral
    note: str | None = Field(default=None, max_length=500)
    action: str | None = Field(default=None, max_length=60)
    actor: str = Field(default="Elena Vance (Ops Lead)", min_length=1, max_length=120)


class BulkAssignRequest(BaseModel):
    ticketIds: list[str] = Field(min_length=1)
    department: str = Field(min_length=1, max_length=100)
    actor: str = Field(default="Elena Vance (Ops Lead)", min_length=1, max_length=120)


class BulkAssignResponse(BaseModel):
    updatedCount: int
    department: str
    tickets: list[TicketSchema]


class PolicyPageSchema(BaseModel):
    pageNumber: int
    section: str
    beforeText: str
    highlightedPassage: str
    afterText: str


class PolicyDocumentSchema(BaseModel):
    id: str
    name: str
    docType: DocTypeLiteral
    category: str
    version: str
    updated: str
    verification: VerificationLiteral
    indexed: bool
    totalPages: int
    defaultPage: int
    pages: list[PolicyPageSchema]


class CreatePolicyRequest(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    category: str = Field(min_length=1, max_length=100)
    docType: DocTypeLiteral
    passage: str = Field(min_length=1, max_length=2000)
    actor: str = Field(default="Elena Vance (Ops Lead)", min_length=1, max_length=120)


class PoliciesListResponse(BaseModel):
    disclaimer: str = "Synthetic demonstration policy corpus only. Not official DAKH documents."
    count: int
    policies: list[PolicyDocumentSchema]


class AuditEntrySchema(BaseModel):
    id: str
    timestamp: str
    ticketId: str
    action: str
    actor: str
    details: str


class AuditListResponse(BaseModel):
    count: int
    auditLogs: list[AuditEntrySchema]
