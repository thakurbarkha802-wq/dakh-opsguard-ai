from typing import Any, Literal
from pydantic import BaseModel, Field


class ClassifyRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)


class TermContributionSchema(BaseModel):
    term: str
    weight: float
    direction: Literal["supporting", "opposing"]


class ClassifyResponse(BaseModel):
    predictedCategory: str
    confidence: float
    calibrated: bool
    lowConfidence: bool
    uncertaintyReason: str | None = None
    topTerms: list[TermContributionSchema]
    explanation: str
    classProbabilities: dict[str, float]
    modelVersion: str


class RecommendPriorityRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    category: str | None = None


class PriorityFeatureSchema(BaseModel):
    feature: str
    points: int
    reason: str


class RecommendPriorityResponse(BaseModel):
    recommendedPriority: Literal["Critical", "High", "Medium", "Low"]
    score: int
    contributingFeatures: list[PriorityFeatureSchema]
    reasons: list[str]
    warnings: list[str]


class RouteTicketRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)


class RouteTicketResponse(BaseModel):
    predictedCategory: str
    confidence: float
    recommendedDepartment: str
    rationale: str
    alternativeDepartment: str | None = None
    requiresOperatorApproval: bool = True


class AnalyzeTicketRequest(BaseModel):
    ticketId: str | None = None
    text: str | None = Field(default=None, max_length=4000)


class RetrievedPassageSchema(BaseModel):
    docId: str
    docName: str
    page: int
    chunkIndex: int
    relevanceScore: float
    excerpt: str


class LlmSuggestionSchema(BaseModel):
    status: Literal["available", "unavailable"]
    model: str | None = None
    suggestion: str | None = None
    message: str | None = None


class AnalyzeTicketResponse(BaseModel):
    ticketId: str | None = None
    inputText: str
    classification: ClassifyResponse
    priority: RecommendPriorityResponse
    routing: RouteTicketResponse
    policyRetrieval: dict[str, Any]
    llmSuggestion: LlmSuggestionSchema


class IngestPolicyResponse(BaseModel):
    docId: str
    name: str
    verification: str
    approvedForRag: bool
    pagesExtracted: int
    chunksIndexed: int
    message: str


class AskPolicyRequest(BaseModel):
    question: str = Field(min_length=2, max_length=2000)
    topK: int = Field(default=3, ge=1, le=8)


class AskPolicyResponse(BaseModel):
    question: str
    insufficientEvidence: bool
    reason: str | None = None
    approvedChunksSearched: int
    passages: list[RetrievedPassageSchema]
    llmAnswer: LlmSuggestionSchema


class ModelInfoResponse(BaseModel):
    modelVersion: str
    algorithm: str
    trainedAt: str
    artifactPath: str
    metrics: dict[str, Any]
    ragApprovedChunks: int
    ragUnapprovedChunks: int
    geminiConfigured: bool
    geminiModel: str
