# VISE Platform — Architectural Decisions

## D1: CSS Strategy
- Decision: CSS variables + Tailwind CSS for styling
- Rationale: Tailwind for rapid development, CSS variables for theme switching (dark mode)

## D2: State Management
- Decision: Zustand for global state, React Query patterns via custom hooks for server state
- Rationale: Zustand is lightweight and works well with TypeScript. Axios interceptors handle auth.

## D3: Database
- Decision: PostgreSQL 14 with SQLAlchemy 2.0 async patterns
- Rationale: Spec requires PostgreSQL. Using synchronous SQLAlchemy for simplicity (no async complexity needed for localhost).

## D4: PDF Generation
- Decision: WeasyPrint for HTML→PDF conversion
- Rationale: Spec requires it. Fallback to raw HTML if WeasyPrint install fails.

## D5: No Paid Services
- Decision: All computation local. No API keys, no cloud services.
- Rationale: Spec requirement. Financial math via numpy/pandas. No LLM calls.

## D6: Port Configuration
- Decision: Backend :8000, Frontend :3000 (Vite dev), nginx :80
- Rationale: Standard convention per spec.
