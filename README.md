# DAKH OpsGuard AI

Operational Intelligence, Triage Queue, Explainable AI Workspace, and Policy RAG platform for student support operations.

> **Disclaimer:** Ticket records, policies, and baseline ML training data in this repository are **synthetic demonstration data**. They do not represent real DAKH company metrics, internal systems, or production ticket distributions.

## Architecture

- **Frontend (`frontend/`):** React + TypeScript + Vite + Tailwind CSS + Recharts + Lucide React.
- **Backend (`backend/`):** FastAPI + SQLAlchemy + SQLite (`opsguard_demo.db`) + Audit Logging.
- **AI Intelligence Engine (`backend/app/ai/`):**
  - **Ticket Classification:** `TfidfVectorizer` (1-2 ngrams) + `LogisticRegression` with `CalibratedClassifierCV` (only when training fold counts support calibration) and exact coefficient-based term attribution.
  - **Priority Recommendation:** Deterministic rule + feature-scoring engine evaluating outage, lockout, deadline, and blast-radius cues with uncertainty warnings.
  - **Department Routing:** Configurable category-to-department mapping with ambiguity alternatives; requires explicit operator approval before mutating SQLite records.
  - **Policy RAG:** `.pdf` (`pypdf`) and `.txt` extraction, chunking with page metadata, TF-IDF cosine-similarity vector retrieval over **approved policies only** (unapproved/draft uploads are excluded from authoritative answers).
  - **Gemini LLM Integration:** Optional backend-only `google-genai` client (`GEMINI_API_KEY`) for evidence-grounded resolution suggestions; degrades gracefully with a clear `unavailable` state when unconfigured.

## Quick Start

### 1. Backend (FastAPI + SQLite + AI Engine)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- Health endpoint: `http://localhost:8000/api/health`
- Model & evaluation info: `http://localhost:8000/api/ai/model-info`
- OpenAPI docs: `http://localhost:8000/docs`

### 2. Frontend (Vite + React)

```powershell
cd frontend
npm install
npm run dev
```

- App URL: `http://localhost:5173`

### 3. Tests

```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```
