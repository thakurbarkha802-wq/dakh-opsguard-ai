import json
from pathlib import Path
from fastapi import APIRouter
from app.schemas import DemoTicketSummary, DemoTicketsResponse

router = APIRouter(tags=["demo"])

SAMPLE_DATA_PATH = Path(__file__).resolve().parents[3] / "sample-data" / "demo-dataset.json"


@router.get("/tickets", response_model=DemoTicketsResponse)
def list_demo_tickets() -> DemoTicketsResponse:
    """Return synthetic demonstration tickets from sample-data/demo-dataset.json."""
    if SAMPLE_DATA_PATH.exists():
        raw = json.loads(SAMPLE_DATA_PATH.read_text(encoding="utf-8"))
        tickets = [DemoTicketSummary(**item) for item in raw.get("tickets", [])]
        disclaimer = raw.get("metadata", {}).get(
            "disclaimer", "Synthetic demonstration dataset only."
        )
    else:
        tickets = []
        disclaimer = "Synthetic demonstration dataset only."

    return DemoTicketsResponse(
        disclaimer=disclaimer,
        count=len(tickets),
        tickets=tickets,
    )
