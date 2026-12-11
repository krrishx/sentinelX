# SentinelX

**AI-Powered Criminal Network & Intelligence Analysis System** (`SIH26189`)

SentinelX combines an interactive React + Cytoscape.js investigation dashboard with a FastAPI + NetworkX + XGBoost backend to ingest FIRs, resolve entities, map criminal networks, detect gangs, and generate intelligence reports.

---

## Features

- **Interactive Network Graph** — Visualize suspects, cases, and inferred relationships using Cytoscape.js (`fcose` layout) with an interactive suspect inspection drawer.
- **FIR Upload & Extraction** — Upload FIR documents for automated parsing, NLP entity resolution, and historical link matching.
- **Suspect Analysis & Ranking** — Risk scoring, anomaly detection, and suspect ranking backed by an XGBoost ML pipeline and explainability service.
- **Gang Detection** — Community and cluster analysis over criminal relationship graphs using NetworkX.
- **Case Timeline & Database Management** — Track chronological case events and manage persons, cases, and relationships.
- **AI Report Generator** — Generate and export structured intelligence reports (with PDF export via `jsPDF` and `html2canvas`).

---

## Tech Stack

### Frontend
- **React 19**, **TypeScript**, **Vite**
- **Tailwind CSS v4**
- **Cytoscape.js** & `cytoscape-fcose` (graph visualization)
- **TanStack React Query** & **Axios** (API state & requests)
- **Recharts**, **Lucide React**, **jsPDF**, **html2canvas**

### Backend
- **FastAPI** & **Uvicorn**
- **SQLAlchemy** (ORM & database models)
- **NetworkX** (graph & gang analysis)
- **XGBoost** (`backend/ml_models/sentinelx_xgboost_pipeline.joblib`)
- **PyJWT** & **Argon2** (`argon2-cffi`, `pwdlib`) for authentication

---

## Project Structure

```text
SentinelX/
├── src/
│   ├── api/                 # Axios API clients (client, fir, graph)
│   ├── components/          # Dashboard, NetworkGraph, FirUpload, GangDetection, etc.
│   ├── hooks/               # Custom React hooks (useGraph, useNodeDetails)
│   ├── services/            # Frontend graph services
│   └── types/               # TypeScript definitions
├── backend/
│   ├── app/
│   │   ├── core/            # Auth & security utilities
│   │   ├── database/        # SQLAlchemy engine & base setup
│   │   ├── models/          # User, Person, Case, Relationship models
│   │   ├── routes/          # FastAPI routers (user, person, case, relationship, graph, ai, fir)
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── services/        # NLP, FIR parser/extractor, ML/AI risk, graph & anomaly services
│   │   ├── main.py          # FastAPI application entrypoint
│   │   └── seed_data.py     # Initial database seeding
│   ├── ML/                  # Model training and test scripts
│   ├── ml_models/           # Trained XGBoost pipeline, metadata, and datasets
│   ├── tests/               # Backend test suite
│   └── requirements.txt
├── .env.example
├── package.json
└── vite.config.ts
```

---

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended)
- **Python** (3.10+ recommended)

### 1. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:
- **Windows (PowerShell):** `.\venv\Scripts\Activate.ps1`
- **macOS/Linux:** `source venv/bin/activate`

Install dependencies and start the API server:

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8001
```

On Windows, you can also start the backend from the project root using:

```bash
npm run backend
```

Once running, the interactive API documentation is available at:
- Swagger UI: `http://127.0.0.1:8001/docs`
- Health check: `http://127.0.0.1:8001/health`

### 2. Frontend Setup

From the project root:

```bash
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:3000` and proxies `/api`, `/users`, `/persons`, `/cases`, and `/relationships` to `http://127.0.0.1:8001` (configurable via `VITE_BACKEND_URL`).

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite frontend dev server on port `3000` |
| `npm run build` | Type-check with `tsc` and build production assets |
| `npm run preview` | Preview the production build |
| `npm run backend` | Start the FastAPI backend on port `8001` (Windows venv) |
| `npm run backend:seed` | Run `app.seed_data` to seed the database (Windows venv) |

---

## Running Backend Tests

```bash
cd backend
pytest
```
