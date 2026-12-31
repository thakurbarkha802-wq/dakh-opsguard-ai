from __future__ import annotations

from dataclasses import dataclass
from io import BytesIO
from pathlib import Path

import numpy as np
from pypdf import PdfReader
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import PolicyChunkModel

ALLOWED_EXTENSIONS = {".pdf", ".txt"}


@dataclass
class RetrievedPassage:
    doc_id: str
    doc_name: str
    page: int
    chunk_index: int
    relevance_score: float
    excerpt: str


@dataclass
class RagRetrievalResult:
    passages: list[RetrievedPassage]
    insufficient_evidence: bool
    reason: str | None
    approved_chunks_searched: int


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 80) -> list[str]:
    cleaned = " ".join(text.split())
    if not cleaned:
        return []
    if len(cleaned) <= chunk_size:
        return [cleaned]

    chunks: list[str] = []
    start = 0
    while start < len(cleaned):
        end = min(len(cleaned), start + chunk_size)
        chunks.append(cleaned[start:end].strip())
        if end >= len(cleaned):
            break
        start = max(0, end - overlap)
    return chunks


def extract_pages_from_bytes(
    filename: str,
    content: bytes,
    max_upload_bytes: int,
) -> list[tuple[int, str]]:
    if not filename:
        raise ValueError("Filename is required.")
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(f"Unsupported file type '{ext}'. Allowed types: .pdf, .txt")
    if len(content) == 0:
        raise ValueError("Uploaded file is empty.")
    if len(content) > max_upload_bytes:
        raise ValueError(
            f"File size ({len(content)} bytes) exceeds limit ({max_upload_bytes} bytes)."
        )

    if ext == ".txt":
        try:
            text = content.decode("utf-8")
        except UnicodeDecodeError:
            text = content.decode("latin-1")
        if not text.strip():
            raise ValueError("Uploaded TXT file contains no readable text.")
        return [(1, text)]

    # PDF extraction per page
    try:
        reader = PdfReader(BytesIO(content))
    except Exception as exc:
        raise ValueError(f"Invalid or corrupted PDF file: {exc}") from exc

    pages: list[tuple[int, str]] = []
    for idx, page in enumerate(reader.pages, start=1):
        extracted = (page.extract_text() or "").strip()
        if extracted:
            pages.append((idx, extracted))

    if not pages:
        raise ValueError("Uploaded PDF contains no extractable text.")
    return pages


def index_policy_pages(
    db: Session,
    doc_id: str,
    doc_name: str,
    pages: list[tuple[int, str]],
    approved: bool,
) -> int:
    """Chunk and store policy pages in SQLite policy_chunks table."""
    existing = db.query(PolicyChunkModel).filter(PolicyChunkModel.doc_id == doc_id).count()
    if existing > 0:
        return existing

    created = 0
    for page_num, page_text in pages:
        for chunk_idx, piece in enumerate(chunk_text(page_text)):
            db.add(
                PolicyChunkModel(
                    doc_id=doc_id,
                    doc_name=doc_name,
                    page=page_num,
                    chunk_index=chunk_idx,
                    approved=approved,
                    text=piece,
                )
            )
            created += 1
    return created


def retrieve_approved_passages(
    db: Session,
    query: str,
    top_k: int = 3,
    min_score: float | None = None,
) -> RagRetrievalResult:
    """Vector-retrieve passages strictly from approved policy chunks."""
    threshold = (
        min_score if min_score is not None else get_settings().rag_min_relevance_threshold
    )
    approved_chunks = (
        db.query(PolicyChunkModel)
        .filter(PolicyChunkModel.approved.is_(True))
        .all()
    )
    if not approved_chunks:
        return RagRetrievalResult(
            passages=[],
            insufficient_evidence=True,
            reason="No sufficiently relevant approved policy evidence found.",
            approved_chunks_searched=0,
        )

    corpus = [c.text for c in approved_chunks]
    vectorizer = TfidfVectorizer(ngram_range=(1, 2), stop_words="english")
    matrix = vectorizer.fit_transform(corpus)
    query_vec = vectorizer.transform([query.strip()])

    scores = cosine_similarity(query_vec, matrix)[0]
    ranked_indices = np.argsort(scores)[::-1]

    passages: list[RetrievedPassage] = []
    for idx in ranked_indices[:top_k]:
        score = float(scores[idx])
        if score >= threshold:
            chunk = approved_chunks[int(idx)]
            passages.append(
                RetrievedPassage(
                    doc_id=chunk.doc_id,
                    doc_name=chunk.doc_name,
                    page=chunk.page,
                    chunk_index=chunk.chunk_index,
                    relevance_score=round(score, 4),
                    excerpt=chunk.text,
                )
            )

    if not passages:
        return RagRetrievalResult(
            passages=[],
            insufficient_evidence=True,
            reason="No sufficiently relevant approved policy evidence found.",
            approved_chunks_searched=len(approved_chunks),
        )

    return RagRetrievalResult(
        passages=passages,
        insufficient_evidence=False,
        reason=None,
        approved_chunks_searched=len(approved_chunks),
    )
