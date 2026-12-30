from typing import Literal
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    service: str
    environment: str
    persistence: Literal["none (synthetic demo data)"] = "none (synthetic demo data)"


class DemoTicketSummary(BaseModel):
    id: str
    title: str
    subtitle: str
    category: str
    priority: Literal["Critical", "High", "Medium", "Low"]
    department: str
    sla: str
    confidence: int = Field(ge=0, le=100)
    status: str
    student: str
    studentId: str
    cohort: str


class DemoTicketsResponse(BaseModel):
    disclaimer: str
    count: int
    tickets: list[DemoTicketSummary]
