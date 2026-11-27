# ReproForge ⚡

> **AI-Powered Bug Investigation & Reproduction Platform**  
> Turn application failures into actionable investigations with AI-powered root cause analysis, reproducible test cases, and surgical patch generation.

---

## 🚀 Overview

ReproForge is a developer-focused SaaS platform designed for software engineers and site reliability teams. When a critical production incident occurs, ReproForge accepts raw error logs, stack traces, code snippets, and API payloads, normalizes and sanitizes evidence, queries ground-truth architecture runbooks via PostgreSQL `pgvector`, and uses Gemini to synthesize high-confidence diagnoses with executable reproduction test cases (pytest & Jest).

---

## 🛠️ Architecture & Tech Stack

### Frontend
- **Framework**: Next.js 15 (App Router)
- **Language**: JavaScript / React (`.jsx` / `.js`)
- **Styling**: Tailwind CSS (Tailwind v4 dark developer theme)
- **Icons**: Lucide React
- **Analytics Charts**: Recharts
- **Animations**: Framer Motion

### Backend
- **Framework**: Python 3.11+, FastAPI, Pydantic v2
- **Database ORM**: SQLAlchemy 2 (Async) & Alembic
- **Vector Retrieval**: PostgreSQL + pgvector
- **AI Core**: Google Gemini 1.5 Pro / Flash

### Infrastructure
- **Containerization**: Docker & Docker Compose
- **Deployment**: Vercel (Frontend) & Render / Railway (Backend)

---

## 📂 Repository Structure

```
ReproForge/
├── docker-compose.yml          # PostgreSQL pgvector + Backend + Frontend
├── .env.example                # Full environment template
├── .gitignore                  # Git ignore rules
├── README.md                   # Project documentation
│
├── frontend/                   # Next.js App Router Frontend (.jsx / .js)
│   ├── package.json
│   ├── next.config.mjs
│   ├── jsconfig.json
│   └── src/
│       ├── app/
│       │   ├── page.jsx                # Page 1: Landing Page
│       │   ├── layout.jsx              # Root Layout (Dark Developer Theme)
│       │   ├── globals.css             # Tailwind v4 styles
│       │   ├── dashboard/page.jsx      # Page 2: Analytics & Incident Dashboard
│       │   ├── investigations/
│       │   │   ├── page.jsx            # All Investigations Directory
│       │   │   ├── new/page.jsx        # Page 3: New Investigation Creator
│       │   │   └── [id]/page.jsx       # Page 4: Split-Layout Detail & Patch Viewer
│       │   ├── knowledge/page.jsx      # Page 5: Knowledge Base & Vector Index
│       │   ├── analytics/page.jsx      # Page 6: Telemetry & Failure Metrics
│       │   └── settings/page.jsx       # Page 7: Workspace & Engine Settings
│       ├── components/
│       │   ├── layout/
│       │   │   ├── AppShell.jsx        # Shared Authenticated App Shell
│       │   │   ├── Sidebar.jsx         # Persistent Collapsible Navigation Sidebar
│       │   │   └── TopNav.jsx          # Topbar with Cmd+K Global Search & Workspace
│       │   └── dashboard/
│       │       ├── DashboardMetrics.jsx
│       │       ├── RecentInvestigationsTable.jsx
│       │       ├── ActivityTrendChart.jsx
│       │       ├── ErrorDistributionChart.jsx
│       │       ├── AffectedModulesList.jsx
│       │       ├── RecentFindingsFeed.jsx
│       │       └── DashboardEmptyState.jsx
│       └── lib/
│           ├── mockData.js             # Realistic Seed Incident Telemetry
│           └── utils.js                # Tailwind & Formatter Utilities
│
└── backend/                    # FastAPI Core
    ├── Dockerfile
    ├── requirements.txt
    └── app/
        ├── main.py                     # FastAPI entrypoint
        ├── core/config.py              # Pydantic v2 settings
        └── api/routes/health.py        # Health & readiness endpoints
```

---

## 🏃 Getting Started (Local Development)

### 1. Prerequisites
- Node.js 18+ (Tested on v20+)
- Python 3.11+
- Docker & Docker Compose (optional for database)

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run build    # Or npm run dev
```
Visit [http://localhost:3000](http://localhost:3000) to view the application.

### 3. Backend Setup
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Open [http://localhost:8000/api/v1/docs](http://localhost:8000/api/v1/docs) for the interactive OpenAPI documentation.
