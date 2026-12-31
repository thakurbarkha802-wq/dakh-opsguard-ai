import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.ai.classifier import TicketClassifierService
from app.ai.dataset import LabelledExample, SYNTHETIC_TRAINING_DATA
from app.ai.priority import recommend_priority
from app.ai.rag import retrieve_approved_passages
from app.ai.routing import route_by_category
from app.database import Base, get_db
from app.main import app
from app.models import TicketModel
from app.seed import init_db_and_seed


@pytest.fixture()
def ai_client(tmp_path):
    db_file = tmp_path / "test_ai_opsguard.db"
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


def test_classifier_train_eval_and_explainability(tmp_path):
    svc = TicketClassifierService(artifact_path=tmp_path / "model.joblib")
    metrics = svc.train_and_save(SYNTHETIC_TRAINING_DATA)

    assert metrics["train_size"] + metrics["test_size"] == len(SYNTHETIC_TRAINING_DATA)
    assert metrics["stratified"] is True
    assert metrics["calibrated"] is True
    assert metrics["f1_macro"] >= 0.70
    assert len(metrics["confusion_matrix"]) == 6

    res = svc.classify("Portal returning 502 Bad Gateway on final internship PDF upload before deadline")
    assert res.predicted_category == "Platform Access"
    assert res.confidence > 0.4
    assert len(res.top_terms) > 0
    assert "TF-IDF + LogisticRegression" in res.explanation


def test_classifier_handles_insufficient_class_examples_safely(tmp_path):
    small_data = [
        LabelledExample("portal 502 upload error", "Platform Access"),
        LabelledExample("mfa token lockout", "Identity & SSO"),
        LabelledExample("certificate spelling fix", "Credentials"),
        LabelledExample("capstone grading overdue", "Evaluation"),
        LabelledExample("week 6 lab dataset", "LMS Content"),
    ]
    svc = TicketClassifierService(artifact_path=tmp_path / "small.joblib")
    metrics = svc.train_and_save(small_data, test_size=0.4)
    assert metrics["stratified"] is False
    assert metrics["calibrated"] is False
    res = svc.classify("xyzzy unknown token")
    assert res.low_confidence is True
    assert res.uncertainty_reason is not None


def test_priority_rules_and_insufficient_info_warning():
    crit = recommend_priority(
        "Internship submission portal unavailable with 502 error for 34 students ahead of cohort deadline today",
        category="Platform Access",
    )
    assert crit.recommended_priority == "Critical"
    assert crit.score >= 70
    assert len(crit.reasons) >= 3

    vague = recommend_priority("Help please")
    assert vague.recommended_priority == "Low"
    assert len(vague.warnings) >= 1


def test_department_routing_and_ambiguity():
    route = route_by_category(
        "Identity & SSO",
        class_probabilities={"Identity & SSO": 0.52, "Platform Access": 0.31, "Evaluation": 0.17},
        confidence=0.52,
    )
    assert route.recommended_department == "Identity & Access"
    assert route.alternative_department == "Infrastructure Ops"
    assert route.requires_operator_approval is True


def test_rag_retrieval_excludes_unapproved_policies_and_handles_missing_evidence(ai_client):
    c, SessionMaker = ai_client

    # Approved policy (DEMO-DOC-01) should be retrieved for submission 5xx outage
    with SessionMaker() as db:
        found = retrieve_approved_passages(
            db, "submission endpoint returns 5xx errors within 4 hours of cohort deadline"
        )
        assert found.insufficient_evidence is False
        assert any(p.doc_id == "DEMO-DOC-01" for p in found.passages)
        # Unapproved draft (DEMO-DOC-04) must NOT be retrieved even for MFA bypass query
        mfa_query = retrieve_approved_passages(db, "Temporary MFA bypass codes dual-channel verification")
        assert all(p.doc_id != "DEMO-DOC-04" for p in mfa_query.passages)

        # Completely unrelated query -> insufficient evidence with exact message
        missing = retrieve_approved_passages(db, "cafeteria menu vegetarian lunch schedule")
        assert missing.insufficient_evidence is True
        assert missing.passages == []
        assert missing.reason == "No sufficiently relevant approved policy evidence found."

        # Low-overlap query below threshold must not return unrelated chunks
        low_overlap = retrieve_approved_passages(db, "mentor sprint review calendar dst timezone")
        assert low_overlap.insufficient_evidence is True
        assert low_overlap.passages == []
        assert low_overlap.reason == "No sufficiently relevant approved policy evidence found."

    # Ingest a new TXT policy via API: must be Awaiting Approval & excluded from authoritative RAG
    ingest = c.post(
        "/api/ai/ingest-policy",
        files={"file": ("secret_draft.txt", b"Quantum teleportation SOP clause 99.", "text/plain")},
        data={"category": "Incident Ops", "doc_type": "SOP"},
    )
    assert ingest.status_code == 201
    assert ingest.json()["approvedForRag"] is False

    ask_unapproved = c.post(
        "/api/ai/ask-policy",
        json={"question": "Quantum teleportation SOP clause 99"},
    )
    assert ask_unapproved.status_code == 200
    assert ask_unapproved.json()["insufficientEvidence"] is True


def test_ingest_policy_validation_rejects_bad_file_type(ai_client):
    c, _ = ai_client
    bad = c.post(
        "/api/ai/ingest-policy",
        files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
    )
    assert bad.status_code == 400


def test_ai_endpoints_and_unavailable_gemini(ai_client, monkeypatch):
    c, SessionMaker = ai_client
    monkeypatch.setenv("GEMINI_API_KEY", "")
    from app.config import get_settings

    get_settings.cache_clear()

    # 1. Classify
    cls_res = c.post("/api/ai/classify", json={"text": "Cannot open Week 6 lab dataset repository"})
    assert cls_res.status_code == 200
    assert cls_res.json()["predictedCategory"] == "LMS Content"

    # 2. Recommend priority
    prio_res = c.post("/api/ai/recommend-priority", json={"text": "502 outage before cohort deadline today"})
    assert prio_res.status_code == 200
    assert prio_res.json()["recommendedPriority"] in {"High", "Critical"}

    # 3. Route ticket (must not mutate DB)
    route_res = c.post("/api/ai/route-ticket", json={"text": "Legal name spelling mismatch on PDF certificate"})
    assert route_res.status_code == 200
    assert route_res.json()["recommendedDepartment"] == "Registrar & Records"
    assert route_res.json()["requiresOperatorApproval"] is True

    # 4. Analyze ticket with Gemini unavailable
    analyze_res = c.post("/api/ai/analyze-ticket", json={"ticketId": "OPS-4821"})
    assert analyze_res.status_code == 200
    body = analyze_res.json()
    assert body["classification"]["predictedCategory"] == "Platform Access"
    assert body["llmSuggestion"]["status"] == "unavailable"
    assert body["routing"]["requiresOperatorApproval"] is True

    # Verify routing did NOT auto-mutate OPS-4821
    with SessionMaker() as db:
        t = db.query(TicketModel).filter_by(id="OPS-4821").first()
        assert t is not None
        assert t.department_name == "Infrastructure Ops"

    # 5. Model info
    info_res = c.get("/api/ai/model-info")
    assert info_res.status_code == 200
    assert info_res.json()["geminiConfigured"] is False
    assert "f1_macro" in info_res.json()["metrics"]
