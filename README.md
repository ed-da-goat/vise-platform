# VISE Platform

AI-powered portfolio management platform for wealth advisors. Builds, manages, and explains personalized investment portfolios.

## Features

- **BUILD**: Portfolio construction with risk profiling, factor tilts, ESG filtering, direct indexing
- **MANAGE**: Automated rebalancing, tax-loss harvesting, cash management
- **EXPLAIN**: Portfolio X-Ray analytics, side-by-side comparisons, PDF report generation
- **CRM**: Client management, document storage, activity tracking
- **Workflows**: Automated TLH scans, drift checks, quarterly reviews

## Prerequisites

Install via Homebrew on macOS:

```bash
brew install python@3.11 node postgresql@14
brew services start postgresql@14
```

## Quick Start

```bash
# Clone and start
git clone <repo-url> vise-platform
cd vise-platform
./start.sh
```

The start script will:
1. Verify PostgreSQL is running
2. Create the `vise_platform` database if needed
3. Set up Python virtual environment and install dependencies
4. Run database migrations
5. Seed sample data (15 clients, 5 portfolios, model portfolios)
6. Start the backend (port 8000) and frontend (port 3000)

Open http://localhost:3000 in your browser.

## Manual Setup

### Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Create database
createdb vise_platform

# Run migrations
alembic upgrade head

# Seed data
python seed.py

# Start server
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Stopping

```bash
./stop.sh
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.11, FastAPI, SQLAlchemy 2.0, Alembic |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Database | PostgreSQL 14 |
| Charts | Recharts, D3.js |
| Animations | Framer Motion |
| Icons | Lucide React |
| State | Zustand |
| HTTP | Axios |

## API Documentation

With the backend running, visit http://localhost:8000/docs for interactive Swagger documentation.

## Project Structure

```
vise-platform/
├── backend/
│   ├── app/
│   │   ├── api/          # FastAPI route handlers
│   │   ├── models/       # SQLAlchemy ORM models
│   │   ├── schemas/      # Pydantic v2 schemas
│   │   ├── services/     # Business logic
│   │   ├── portfolio/    # Portfolio construction engine
│   │   ├── rebalancer/   # Rebalancing + TLH engine
│   │   ├── cashflow/     # Cash management engine
│   │   ├── analytics/    # X-Ray + comparison engine
│   │   └── reports/      # Proposal/report generator
│   ├── alembic/          # Database migrations
│   ├── main.py           # FastAPI application
│   └── seed.py           # Sample data seeder
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── ui/       # 18 Apple design system components
│       │   ├── layout/   # Sidebar, TopBar, PageWrapper
│       │   ├── charts/   # 10 financial chart components
│       │   └── manage/   # TLH + Cash management components
│       ├── pages/        # All application pages
│       ├── stores/       # Zustand + theme state
│       ├── types/        # TypeScript type definitions
│       └── utils/        # API client, formatters
├── nginx/                # Reverse proxy config
├── start.sh              # One-command startup
└── stop.sh               # Graceful shutdown
```

## Seed Data

The seeder creates:
- **2 users**: Ed Ahrens (admin), Sarah Mitchell (analyst)
- **15 clients**: Georgia-based businesses and individuals across 9 entity types
- **5 model portfolios**: Conservative to Aggressive
- **5 client portfolios**: With realistic holdings, some with embedded losses for TLH testing
- **ETF constituent maps**: SPY top 25 holdings
- **TLH replacement pairs**: 8 bidirectional pairs (SPY/IVV, QQQ/QQQM, etc.)
- **Risk questionnaire template**: 10 scored questions
- **4 workflow templates**: Daily TLH, Weekly Drift, Quarterly Review, Cash Alert
