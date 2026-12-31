from datetime import datetime, timezone
import json
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.ai.classifier import ClassificationResult, classifier_service
from app.ai.llm import generate_grounded_suggestion
from app.ai.priority import recommend_priority
from app.ai.rag import (
    extract_pages_from_bytes,
    index_policy_pages,
    retrieve_approved_passages,
)
from app.ai.routing import route_by_category
from app.ai_schemas import (
    AnalyzeTicketRequest,
    AnalyzeTicketResponse,
    AskPolicyRequest,
    AskPolicyResponse,
    ClassifyRequest,
    ClassifyResponse,
    IngestPolicyResponse,
    LlmSuggestionSchema,
    ModelInfoResponse,
    PriorityFeatureSchema,
    RecommendPriorityRequest,
    RecommendPriorityResponse,
    RetrievedPassageSchema,
    RouteTicketRequest,
    RouteTicketResponse,
    TermContributionSchema,
)
from app.config import get_settings
from app.database import get_db
from app.models import AuditLogModel, PolicyChunkModel, PolicyModel, TicketModel

router = APIRouter(prefix="/ai", tags=["ai"])


def _to_classify_response(res: ClassificationResult) -> ClassifyResponse:
    return ClassifyResponse(
        predictedCategory=res.predicted_category,
        confidence=res.confidence,
        calibrated=res.calibrated,
        lowConfidence=res.low_confidence,
        uncertaintyReason=res.uncertainty_reason,
        topTerms=[
            TermContributionSchema(term=t.term, weight=t.weight, direction=t.direction)
            for t in res.top_terms
        ],
        explanation=res.explanation,
        classProbabilities=res.class_probabilities,
        modelVersion=res.model_version,
    )


@router.post("/classify", response_model=ClassifyResponse)
def classify_ticket(payload: ClassifyRequest) -> ClassifyResponse:
    res = classifier_service.classify(payload.text)
    return _to_classify_response(res)


@router.post("/recommend-priority", response_model=RecommendPriorityResponse)
def recommend_ticket_priority(payload: RecommendPriorityRequest) -> RecommendPriorityResponse:
    category = payload.category
    if not category:
        category = classifier_service.classify(payload.text).predicted_category
    res = recommend_priority(payload.text, category=category)
    return RecommendPriorityResponse(
        recommendedPriority=res.recommended_priority,  # type: ignore[arg-type]
        score=res.score,
        contributingFeatures=[
            PriorityFeatureSchema(feature=f.feature, points=f.points, reason=f.reason)
            for f in res.contributing_features
        ],
        reasons=res.reasons,
        warnings=res.warnings,
    )


@router.post("/route-ticket", response_model=RouteTicketResponse)
def route_ticket(payload: RouteTicketRequest) -> RouteTicketResponse:
    cls_res = classifier_service.classify(payload.text)
    routing = route_by_category(
        cls_res.predicted_category,
        class_probabilities=cls_res.class_probabilities,
        confidence=cls_res.confidence,
    )
    return RouteTicketResponse(
        predictedCategory=cls_res.predicted_category,
        confidence=cls_res.confidence,
        recommendedDepartment=routing.recommended_department,
        rationale=routing.rationale,
        alternativeDepartment=routing.alternative_department,
        requiresOperatorApproval=routing.requires_operator_approval,
    )


@router.post("/analyze-ticket", response_model=AnalyzeTicketResponse)
def analyze_ticket(
    payload: AnalyzeTicketRequest,
    db: Session = Depends(get_db),
) -> AnalyzeTicketResponse:
    input_text = (payload.text or "").strip()
    if payload.ticketId:
        ticket = db.query(TicketModel).filter(TicketModel.id == payload.ticketId).first()
        if not ticket:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Ticket '{payload.ticketId}' not found.",
            )
        if not input_text:
            input_text = f"{ticket.title}. {ticket.full_description} {ticket.student_complaint}".strip()

    if not input_text:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Either 'ticketId' or non-empty 'text' must be provided.",
        )

    cls_res = classifier_service.classify(input_text)
    prio_res = recommend_priority(input_text, category=cls_res.predicted_category)
    route_res = route_by_category(
        cls_res.predicted_category,
        class_probabilities=cls_res.class_probabilities,
        confidence=cls_res.confidence,
    )
    rag_res = retrieve_approved_passages(db, query=input_text, top_k=3)

    prompt_context = (
        f"Ticket ID: {payload.ticketId or 'Ad-hoc'}\n"
        f"Complaint: {input_text}\n"
        f"Predicted Category: {cls_res.predicted_category} ({cls_res.confidence:.0%})\n"
        f"Recommended Priority: {prio_res.recommended_priority}\n"
        f"Recommended Department: {route_res.recommended_department}"
    )
    llm_res = generate_grounded_suggestion(prompt_context, rag_res.passages)

    return AnalyzeTicketResponse(
        ticketId=payload.ticketId,
        inputText=input_text,
        classification=_to_classify_response(cls_res),
        priority=RecommendPriorityResponse(
            recommendedPriority=prio_res.recommended_priority,  # type: ignore[arg-type]
            score=prio_res.score,
            contributingFeatures=[
                PriorityFeatureSchema(feature=f.feature, points=f.points, reason=f.reason)
                for f in prio_res.contributing_features
            ],
            reasons=prio_res.reasons,
            warnings=prio_res.warnings,
        ),
        routing=RouteTicketResponse(
            predictedCategory=cls_res.predicted_category,
            confidence=cls_res.confidence,
            recommendedDepartment=route_res.recommended_department,
            rationale=route_res.rationale,
            alternativeDepartment=route_res.alternative_department,
            requiresOperatorApproval=route_res.requires_operator_approval,
        ),
        policyRetrieval={
            "insufficientEvidence": rag_res.insufficient_evidence,
            "reason": rag_res.reason,
            "approvedChunksSearched": rag_res.approved_chunks_searched,
            "passages": [
                {
                    "docId": p.doc_id,
                    "docName": p.doc_name,
                    "page": p.page,
                    "chunkIndex": p.chunk_index,
                    "relevanceScore": p.relevance_score,
                    "excerpt": p.excerpt,
                }
                for p in rag_res.passages
            ],
        },
        llmSuggestion=LlmSuggestionSchema(
            status=llm_res.status,  # type: ignore[arg-type]
            model=llm_res.model,
            suggestion=llm_res.suggestion,
            message=llm_res.message,
        ),
    )


@router.post("/ingest-policy", response_model=IngestPolicyResponse, status_code=status.HTTP_201_CREATED)
async def ingest_policy_document(
    file: UploadFile = File(...),
    category: str = Form(default="Incident Ops"),
    doc_type: str = Form(default="SOP"),
    db: Session = Depends(get_db),
) -> IngestPolicyResponse:
    settings = get_settings()
    raw_bytes = await file.read()
    safe_name = Path(file.filename or "uploaded_policy.txt").name

    try:
        pages = extract_pages_from_bytes(
            filename=safe_name,
            content=raw_bytes,
            max_upload_bytes=settings.max_upload_bytes,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    doc_id = f"UPL-{uuid4().hex[:6].upper()}"
    now = datetime.now(timezone.utc)
    policy_pages = [
        {
            "pageNumber": page_num,
            "section": f"{page_num}.1",
            "beforeText": "Uploaded policy document (unapproved).",
            "highlightedPassage": page_text[:450],
            "afterText": "Excluded from authoritative RAG answers until verified.",
        }
        for page_num, page_text in pages
    ]

    # Uploaded policies always start as Awaiting Approval and approved=False
    db.add(
        PolicyModel(
            id=doc_id,
            name=safe_name,
            doc_type=doc_type if doc_type in {"Runbook", "SLA Guide", "SOP", "Handbook"} else "SOP",
            category=category,
            version="v0.1",
            updated=now.strftime("%b %d, %Y"),
            verification="Awaiting Approval",
            indexed=False,
            total_pages=len(pages),
            default_page=pages[0][0],
            pages_json=json.dumps(policy_pages),
        )
    )
    db.flush()

    chunks_created = index_policy_pages(
        db,
        doc_id=doc_id,
        doc_name=safe_name,
        pages=pages,
        approved=False,
    )
    db.add(
        AuditLogModel(
            id=f"AUD-{uuid4().hex[:6].upper()}",
            timestamp=now.strftime("%Y-%m-%d %H:%M UTC"),
            ticket_id=doc_id,
            action="Policy Ingested",
            actor="Elena Vance (Ops Lead)",
            details=f"Ingested '{safe_name}' ({len(pages)} page(s), {chunks_created} chunk(s)) as Awaiting Approval.",
            created_at=now,
        )
    )
    db.commit()

    return IngestPolicyResponse(
        docId=doc_id,
        name=safe_name,
        verification="Awaiting Approval",
        approvedForRag=False,
        pagesExtracted=len(pages),
        chunksIndexed=chunks_created,
        message="Document ingested as Awaiting Approval and excluded from authoritative RAG answers until verified.",
    )


@router.post("/ask-policy", response_model=AskPolicyResponse)
def ask_policy(
    payload: AskPolicyRequest,
    db: Session = Depends(get_db),
) -> AskPolicyResponse:
    rag_res = retrieve_approved_passages(db, query=payload.question, top_k=payload.topK)
    passages = [
        RetrievedPassageSchema(
            docId=p.doc_id,
            docName=p.doc_name,
            page=p.page,
            chunkIndex=p.chunk_index,
            relevanceScore=p.relevance_score,
            excerpt=p.excerpt,
        )
        for p in rag_res.passages
    ]

    if rag_res.insufficient_evidence:
        return AskPolicyResponse(
            question=payload.question,
            insufficientEvidence=True,
            reason=rag_res.reason,
            approvedChunksSearched=rag_res.approved_chunks_searched,
            passages=[],
            llmAnswer=LlmSuggestionSchema(
                status="unavailable",
                model=None,
                suggestion=None,
                message="Skipped LLM synthesis because no approved policy passages met the relevance threshold.",
            ),
        )

    llm_res = generate_grounded_suggestion(
        prompt_context=f"Policy Question: {payload.question}",
        passages=rag_res.passages,
    )
    return AskPolicyResponse(
        question=payload.question,
        insufficientEvidence=False,
        reason=None,
        approvedChunksSearched=rag_res.approved_chunks_searched,
        passages=passages,
        llmAnswer=LlmSuggestionSchema(
            status=llm_res.status,  # type: ignore[arg-type]
            model=llm_res.model,
            suggestion=llm_res.suggestion,
            message=llm_res.message,
        ),
    )


@router.get("/model-info", response_model=ModelInfoResponse)
def get_model_info(db: Session = Depends(get_db)) -> ModelInfoResponse:
    settings = get_settings()
    info = classifier_service.get_model_info()
    approved_count = db.query(PolicyChunkModel).filter(PolicyChunkModel.approved.is_(True)).count()
    unapproved_count = db.query(PolicyChunkModel).filter(PolicyChunkModel.approved.is_(False)).count()

    return ModelInfoResponse(
        modelVersion=info["model_version"],
        algorithm=info["algorithm"],
        trainedAt=info["trained_at"],
        artifactPath=info["artifact_path"],
        metrics=info["metrics"],
        ragApprovedChunks=approved_count,
        ragUnapprovedChunks=unapproved_count,
        geminiConfigured=bool((settings.gemini_api_key or "").strip()),
        geminiModel=settings.gemini_model,
    )
