# DAKH OpsGuard AI

Operational Intelligence, Triage Queue, AI Explainability Workspace, and Policy Library platform for student support operations.

> **Note:** This repository contains a frontend + backend foundation built from Google Stitch design references using **synthetic demonstration data only**. No real DAKH company metrics, internal systems, live AI models, or database persistence are connected.

## Project Structure

```text
dakh-opsguard-ai/
├── frontend/                 # React + TypeScript + Vite + Tailwind CSS
├── backend/                  # Python FastAPI foundation
├── docs/
│   └── stitch-references/    # Original Google Stitch HTML & PNG references
├── sample-data/              # Synthetic demonstration JSON dataset
├── .env.example              # Environment variable template
├── .gitignore
└── README.md
```

## Quick Start

### 1. Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend dev server runs at `http://localhost:5173`.

### 2. Backend

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The FastAPI server runs at `http://localhost:8000` with health check at `GET /api/health` and OpenAPI docs at `http://localhost:8000/docs`.
