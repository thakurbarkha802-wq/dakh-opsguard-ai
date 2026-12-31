import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database import Base, get_db
from app.main import app
from app.models import AuditLogModel, DepartmentModel, PolicyModel, TicketModel
from app.seed import init_db_and_seed


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_opsguard.db"
    test_engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
        future=True,
    )
    TestingSessionLocal = sessionmaker(
        autocommit=False, autoflush=False, bind=test_engine, future=True
    )

    Base.metadata.create_all(bind=test_engine)
    with TestingSessionLocal() as db:
        init_db_and_seed(db, create_tables=False)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c, TestingSessionLocal
    app.dependency_overrides.clear()


def test_health_endpoint(client):
    c, _ = client
    res = c.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database"] == "connected"
    assert "sqlite" in body["persistence"]


def test_idempotent_seeding(client):
    _, SessionMaker = client
    with SessionMaker() as db:
        init_db_and_seed(db, create_tables=False)
        init_db_and_seed(db, create_tables=False)
        assert db.query(TicketModel).count() == 6
        assert db.query(DepartmentModel).count() == 6
        assert db.query(PolicyModel).count() == 6
        assert db.query(AuditLogModel).count() == 2


def test_fetch_tickets_and_filter(client):
    c, _ = client
    res = c.get("/api/tickets")
    assert res.status_code == 200
    body = res.json()
    assert body["count"] == 6
    assert len(body["departments"]) == 6

    filtered = c.get("/api/tickets", params={"priority": "Critical"})
    assert filtered.status_code == 200
    assert filtered.json()["count"] == 2


def test_update_priority_persists_and_logs_audit(client):
    c, SessionMaker = client
    res = c.patch("/api/tickets/OPS-4821/priority", json={"priority": "High"})
    assert res.status_code == 200
    assert res.json()["priority"] == "High"

    # Verify via fresh DB session and API
    with SessionMaker() as db:
        ticket = db.query(TicketModel).filter_by(id="OPS-4821").first()
        assert ticket is not None
        assert ticket.priority == "High"

    audit = c.get("/api/audit-logs").json()["auditLogs"]
    assert any(a["ticketId"] == "OPS-4821" and a["action"] == "Priority Updated" for a in audit)


def test_assign_department_persists_and_validates(client):
    c, SessionMaker = client
    res = c.patch("/api/tickets/OPS-4821/department", json={"department": "Academic Review"})
    assert res.status_code == 200
    assert res.json()["department"] == "Academic Review"

    with SessionMaker() as db:
        ticket = db.query(TicketModel).filter_by(id="OPS-4821").first()
        assert ticket is not None
        assert ticket.department_name == "Academic Review"

    bad = c.patch("/api/tickets/OPS-4821/department", json={"department": "Nonexistent Dept"})
    assert bad.status_code == 400


def test_update_status_persists_and_logs_audit(client):
    c, _ = client
    res = c.patch(
        "/api/tickets/OPS-4819/status",
        json={"status": "Approved & Routed", "note": "Routed to backup pool"},
    )
    assert res.status_code == 200
    body1 = res.json()
    assert body1["status"] == "Approved & Routed"
    assert body1["alreadyApproved"] is False
    assert "Routed to backup pool" in body1["humanReviewNote"]

    audit_after_first = c.get("/api/audit-logs").json()["auditLogs"]
    first_count = sum(
        1
        for a in audit_after_first
        if a["ticketId"] == "OPS-4819" and a["action"] == "Approved & Routed"
    )
    assert first_count == 1

    # Repeated approval must be idempotent, preserve original note, and not duplicate audit log
    res2 = c.patch(
        "/api/tickets/OPS-4819/status",
        json={"status": "Approved & Routed", "note": "Duplicate click note"},
    )
    assert res2.status_code == 200
    body2 = res2.json()
    assert body2["alreadyApproved"] is True
    assert "already approved" in body2["statusMessage"].lower()
    assert "Routed to backup pool" in body2["humanReviewNote"]

    audit_after_second = c.get("/api/audit-logs").json()["auditLogs"]
    second_count = sum(
        1
        for a in audit_after_second
        if a["ticketId"] == "OPS-4819" and a["action"] == "Approved & Routed"
    )
    assert second_count == 1


def test_bulk_assign_and_error_handling(client):
    c, _ = client
    res = c.post(
        "/api/tickets/bulk-assign",
        json={"ticketIds": ["OPS-4821", "OPS-4819"], "department": "Identity & Access"},
    )
    assert res.status_code == 200
    assert res.json()["updatedCount"] == 2

    missing = c.patch("/api/tickets/OPS-9999/priority", json={"priority": "Low"})
    assert missing.status_code == 404

    invalid = c.patch("/api/tickets/OPS-4821/priority", json={"priority": "Urgent"})
    assert invalid.status_code == 422


def test_policies_persistence(client):
    c, _ = client
    res = c.post(
        "/api/policies",
        json={
            "name": "Demo_Test_SOP.pdf",
            "category": "Incident Ops",
            "docType": "SOP",
            "passage": "Synthetic test policy passage.",
        },
    )
    assert res.status_code == 201
    assert res.json()["name"] == "Demo_Test_SOP.pdf"

    all_policies = c.get("/api/policies").json()
    assert all_policies["count"] == 7
