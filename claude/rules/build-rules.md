`
# Build Rules — Always Follow

## Error Recovery
- If a command fails, read the error, attempt fix, retry. Max 3 retries per item.
- After 3 failures: log to BUILD_LOG.md under "## Unresolved Issues", skip, continue.
- NEVER enter infinite retry loops. NEVER stop the build.

## Code Quality
- TypeScript strict mode. No `any` types unless absolutely unavoidable.
- All API responses use Pydantic v2 schemas. Never return raw dicts.
- SQLAlchemy ORM for all DB operations. Never raw SQL in route handlers.
- Soft delete for clients (status→archived). Hard delete for everything else.
- All timestamps UTC. UUIDs for all primary keys.

## Architecture
- Clean separation: routes call services, services call models. Routes never import models directly.
- Every API endpoint must have a frontend consumer. No orphan endpoints.
- All financial calculations go in dedicated engine modules, never in route handlers.
- Use Decimal for all money values. Never float for currency.

## Dependencies
- ZERO paid services or APIs. Everything local, zero cost.
- NO component libraries (MUI, Chakra, shadcn). Apple design system is the library.
- If yfinance fails: use static sample data, document in DECISIONS.md.
- If WeasyPrint fails: fall back to HTML reports viewable in browser.
- If pdfplumber fails: build manual entry UI as primary path.

## Git
- Conventional commits: feat(scope): desc | fix(scope): desc | refactor(scope): desc
- Commit after every completed phase. Never commit broken code.
- Write meaningful commit messages that describe what was built.
```

---
