``
# VISE PLATFORM — Autonomous Build

## WHAT
Full-stack AI-powered portfolio management platform for a CPA/accounting firm in Georgia.
Modeled after https://vise.com/ — builds, manages, and explains personalized portfolios.
Three product pillars: BUILD (portfolio construction) → MANAGE (rebalancing + tax-loss
harvesting + cash management) → EXPLAIN (AI insights + client reporting).
Apple-grade UI. Zero paid services. Localhost deployment.

## HOW
Running unattended: caffeinate -dims & claude --dangerously-skip-permissions
User returns tomorrow. NEVER ask questions. NEVER stop. Make decisions, document them.

## RULES
Read .claude/rules/*.md before starting. They contain persistent guidelines.

## SPECS
Read DESIGN_SYSTEM.md for all UI component specifications.
Read SCHEMA.md for complete database schema.
These files are your source of truth. Reference them throughout the build.

## TECH STACK
- Backend: Python 3.11+ / FastAPI / SQLAlchemy / Alembic / Pydantic v2
- Frontend: React 18 + Vite + TypeScript strict
- Database: PostgreSQL 16
- Charts: Recharts + D3.js
- Animations: Framer Motion
- Icons: Lucide React
- HTTP: Axios | State: Zustand
- PDF parsing: pdfplumber | PDF generation: WeasyPrint (fallback: HTML)
- Financial math: numpy + pandas
- Reverse proxy: nginx | All localhost macOS

## EXECUTION PROTOCOL
1. Create BUILD_LOG.md and DECISIONS.md immediately
2. Execute phases 1-12 in order (defined below)
3. After each phase: run verification, log to BUILD_LOG.md, git commit with conventional format
4. Commit format: "feat(phase-N): description" or "fix(phase-N): description"
5. If ANYTHING fails 3 times: log in BUILD_LOG.md → skip → continue
6. NEVER retry infinitely. NEVER stop the build. ALWAYS move forward.
7. When all phases done: write BUILDCOMPLETE in BUILD_LOG.md

## PROGRESS LOG FORMAT
Append to BUILD_LOG.md:
```
## [TIMESTAMP] Phase N — Description
- Status: COMPLETE | PARTIAL | SKIPPED
- Files: [list]
- Issues: [any]
```

## PROJECT STRUCTURE
```
/vise-platform
  CLAUDE.md                    ← you are here (lean, context-optimized)
  DESIGN_SYSTEM.md             ← full Apple UI spec (read before Phase 1)
  SCHEMA.md                    ← full database schema (read before Phase 2)
  BUILD_LOG.md                 ← progress log (you maintain)
  DECISIONS.md                 ← architectural choices (you maintain)
  README.md                    ← setup guide (you create in Phase 12)
  start.sh / stop.sh
  .claude/rules/               ← persistent rules
  /backend
    main.py
    requirements.txt
    alembic.ini
    /alembic/versions/
    /app
      /api/                    (one route file per resource)
      /models/                 (SQLAlchemy ORM)
      /schemas/                (Pydantic v2)
      /services/               (business logic)
      /db/                     (connection, session)
      /portfolio/              (BUILD — construction engine)
      /rebalancer/             (MANAGE — rebalancing + TLH)
      /cashflow/               (MANAGE — cash management)
      /analytics/              (EXPLAIN — insights engine)
      /extraction/             (PDF statement parser)
      /reports/                (proposal + report generation)
    /templates/                (HTML report templates for WeasyPrint)
    /tests/
    seed.py
  /frontend
    /src
      /components
        /ui/                   (Apple design system — 18 components)
        /layout/               (Sidebar, TopBar, PageWrapper)
        /charts/               (financial visualization components)
        /portfolio/            (BUILD components)
        /manage/               (MANAGE components)
        /explain/              (EXPLAIN components)
      /pages/
      /hooks/
      /stores/
      /styles/
      /utils/
      /types/
  /nginx/nginx.conf
  /uploads/                    (gitignored)
  /generated/                  (gitignored)
```

---

## PHASE EXECUTION

### Phase 1: Foundation + Design System
Read DESIGN_SYSTEM.md. Build:
1. Backend scaffolding (FastAPI, requirements.txt, virtualenv)
2. Frontend scaffolding (Vite + React + TS + Tailwind + all libraries)
3. PostgreSQL + Alembic setup
4. ALL 18 UI components in /frontend/src/components/ui/
5. Layout components (Sidebar, TopBar, PageWrapper, Breadcrumbs)
6. ThemeProvider (dark mode), React Router, Zustand stores, Axios client
Verify: npx tsc --noEmit && npm run build
Commit: feat(phase-1): foundation and apple design system

### Phase 2: Database + Migrations
Read SCHEMA.md. Build:
1. ALL SQLAlchemy models (include future phase tables)
2. Alembic migration for all tables
3. Verify models load: python -c "from app.models import *"
Commit: feat(phase-2): database schema and migrations

### Phase 3: CRM Core
1. Client CRUD (list/search/filter/paginate, detail, create, update, soft-delete)
2. Document upload endpoints
3. Activity log endpoints
4. Dashboard stats endpoint (total clients, total AUM, portfolios, proposals)
5. Seed: 15 GA clients (mixed entity types), 2 users (Ed=admin, Sarah=analyst)
6. Frontend: Dashboard (/), Clients list (/clients), Client detail (/clients/:id), Settings (/settings)
7. All pages with skeleton loaders, empty states, transitions
Verify: curl localhost:8000/api/clients returns JSON, frontend builds
Commit: feat(phase-3): CRM core

### Phase 4: Chart Components
Build in /frontend/src/components/charts/:
1. DonutChart — allocation with center total, segment hover, Framer Motion entrance
2. ScoreGauge — circular 0-100, color gradient (red→green)
3. AllocationBar — horizontal stacked bar, asset class colors
4. ComparisonBar — current vs proposed side-by-side
5. PerformanceLine — time series with benchmark overlay
6. HoldingsTable — sortable, gain/loss coloring, expense ratio flags
7. AllocationTable — asset class, current %, target %, delta coloring
8. TaxImpactChart — bar chart: gains realized, tax liability, net benefit
9. CashFlowChart — line chart: projected cash flows over time
10. RebalanceWaterfall — waterfall chart showing drift → rebalance → aligned
11. Create ChartDemo page with all components rendered with sample data
Verify: npm run build, ChartDemo renders
Commit: feat(phase-4): financial chart components

### Phase 5: Portfolio Construction (BUILD)
Backend /backend/app/portfolio/:
1. Model portfolio CRUD + seed 5 defaults:
   - Conservative Income (70% FI, 20% equity, 10% cash)
   - Moderate Growth (60% equity, 30% FI, 10% alt)
   - Balanced (50/40/10)
   - Growth (75/15/10)
   - Aggressive (90/5/5)
2. Portfolio CRUD + Holdings CRUD (bulk import)
3. Construction engine: given risk profile + preferences → generate target allocation
4. Factor tilt support: value/growth/momentum/quality/low_vol/dividend as weight modifiers
5. Restriction engine: exclude specific tickers, sectors, or asset classes
6. ESG filter: flag/exclude holdings by ESG category
7. Direct indexing logic: for equity sleeve, expand ETF into constituent individual securities (simplified: maintain a mapping table of ETF→top 25 holdings)
8. Seed: 5 client portfolios with 10-30 holdings each (real tickers)
Frontend:
9. Portfolio builder wizard (/portfolios/new): risk profile → asset allocation → factor tilts → restrictions → review → create
10. Portfolio detail page (/portfolios/:id): holdings table, allocation donut, factor exposure, restriction badges
11. Model portfolio library (/models)
Verify: create portfolio via wizard, holdings appear, allocation donut renders
Commit: feat(phase-5): portfolio construction engine

### Phase 6: Rebalancing Engine (MANAGE)
Backend /backend/app/rebalancer/:
1. Drift calculator: compare current weights vs target weights, compute drift per holding
2. Rebalance generator: produce trade list to bring portfolio back to target
   - Respect minimum trade sizes ($100 default)
   - Respect wash sale rules (no repurchase within 30 days of TLH sale)
   - Cash-aware: account for pending cash needs before buying
3. Rebalance review: POST /api/portfolios/:id/rebalance/preview → returns proposed trades without executing
4. Rebalance execute: POST /api/portfolios/:id/rebalance/execute → applies trades, updates holdings
5. Trade log table: store every trade (buy/sell, ticker, qty, price, reason, timestamp)
6. Rebalance history: GET /api/portfolios/:id/rebalances
Frontend:
7. Rebalance dashboard (/manage) — portfolios with drift indicators (green/yellow/red by drift %)
8. Rebalance preview page — trade list table with reason column, approval button
9. Rebalance history timeline per portfolio
Verify: trigger rebalance preview on drifted portfolio, trade list generates
Commit: feat(phase-6): rebalancing engine

### Phase 7: Tax-Loss Harvesting (MANAGE)
Backend /backend/app/rebalancer/tlh.py:
1. TLH scanner: iterate holdings, identify positions with unrealized losses > threshold ($100 default)
2. Replacement mapper: for each harvested position, select a substitute that:
   - Is in the same asset class / sub-class
   - Is NOT substantially identical (different issuer, different index for ETFs)
   - Maintains similar factor exposure
   - Predefined replacement pairs: (SPY→IVV, QQQ→QQQM, VTI→ITOT, AGG→BND, VXUS→IXUS, etc.)
3. Wash sale tracker: maintain 30-day window per ticker, block repurchase within window
4. TLH execution: sell loss position, buy replacement, log both trades with reason="tlh"
5. TLH summary endpoint: GET /api/portfolios/:id/tlh/summary → total harvested YTD, estimated tax savings (apply 20% LTCG + 37% STCG rates)
6. Annual tax budget: per-client setting for max gains/losses target
Frontend:
7. TLH dashboard within /manage — harvested losses YTD, estimated savings, recent harvests
8. TLH opportunity scanner — table of positions with unrealized losses, "Harvest" button per row
9. Wash sale calendar — visual 30-day windows per ticker
Verify: run TLH scan on seeded portfolio with embedded losses, harvest generates trades
Commit: feat(phase-7): tax-loss harvesting engine

### Phase 8: Cash Management (MANAGE)
Backend /backend/app/cashflow/:
1. Cash flow model: per-portfolio target cash % (default 2%), min/max bands
2. Distribution scheduler: schedule recurring withdrawals (monthly/quarterly)
3. Liquidation optimizer: when cash needed, select positions to sell prioritizing:
   - Positions with largest losses first (tax benefit)
   - Positions most overweight vs target
   - Smallest tax impact
4. Cash raise endpoint: POST /api/portfolios/:id/cash/raise?amount=X → returns proposed sells
5. Contribution handler: POST /api/portfolios/:id/cash/invest?amount=X → returns proposed buys to invest new cash toward target allocation
Frontend:
6. Cash management tab within portfolio detail — cash %, distribution schedule, recent flows
7. Raise cash / invest cash modals with trade previews
Verify: raise cash request generates tax-efficient sell list
Commit: feat(phase-8): cash management

### Phase 9: Explain — AI Insights + Reporting
Backend /backend/app/analytics/:
1. Portfolio X-Ray: comprehensive analysis returning:
   - Asset class breakdown with sub-class detail
   - Sector exposure
   - Geographic exposure (US vs international vs emerging)
   - Factor exposure (value/growth/size/quality/momentum)
   - Fee analysis (weighted avg expense ratio, total annual cost)
   - Tax efficiency score
   - Concentration risk (top 5 holdings %, Herfindahl index)
   - Income yield estimate
2. Performance attribution: if cost basis available, calculate simple return vs benchmark
3. Talking points generator: given X-Ray data, produce 5-7 bullet points an advisor can share with a client explaining what the analysis means (rule-based template, not LLM)
4. Comparison engine: current vs proposed portfolio side-by-side across all X-Ray dimensions
5. Report generator: render HTML→PDF proposal via WeasyPrint with:
   - Cover page, executive summary, current portfolio X-Ray, proposed portfolio, comparison, tax transition, next steps
Frontend:
6. X-Ray page (/portfolios/:id/xray) — full visual dashboard of all X-Ray dimensions
7. Comparison page (/comparisons/new) — select current + proposed, view side-by-side
8. Report builder (/reports/new) — select client, comparison, generate + download PDF
9. Insights tab on client detail — key talking points, recent X-Ray highlights
Verify: X-Ray endpoint returns complete analysis, PDF downloads
Commit: feat(phase-9): explain engine and reporting

### Phase 10: Risk Tolerance + Onboarding
1. Questionnaire template (10 questions, same as VRGL prompt spec)
2. Scoring logic: 1-100, mapped to 5 risk profiles
3. POST /api/questionnaires/submit → score, update client, recommend model portfolio
4. Frontend: step-by-step wizard with Framer Motion transitions, animated score reveal
5. Frontend: "Start Onboarding" flow from client detail → questionnaire → portfolio construction → review
Verify: complete questionnaire, score computed, model recommended
Commit: feat(phase-10): risk tolerance and onboarding

### Phase 11: Workflow Automations
1. Workflow engine with triggers: manual, scheduled (APScheduler), event-based
2. Actions: create activity log, rebalance preview, TLH scan, generate report
3. Pre-built templates:
   - "Daily TLH Scan" — run TLH scanner on all active portfolios
   - "Weekly Drift Check" — flag portfolios drifting >5%
   - "Quarterly Review" — generate X-Ray + talking points for all active clients
   - "Cash Low Alert" — flag portfolios with cash below minimum band
4. Frontend: workflows list, builder form, run history
Verify: create and trigger workflow, action executes
Commit: feat(phase-11): workflow automations

### Phase 12: Polish + Deploy
1. nginx config (frontend :3000, backend :8000, nginx :80)
2. start.sh — check Postgres, migrate, seed if empty, start all
3. stop.sh — graceful shutdown
4. README.md — complete Homebrew-based setup guide
5. Final UI pass: transitions, dark mode, responsive (1024px), empty states, skeletons
6. npx tsc --noEmit — must pass
7. Final commit: feat(phase-12): production ready
8. Write BUILDCOMPLETE in BUILD_LOG.md
```

---