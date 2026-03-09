from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import clients, documents, dashboard, users
from app.api import portfolios as portfolios_api, models as models_api
from app.api import rebalance as rebalance_api
from app.api import tlh as tlh_api, cashflow as cashflow_api
from app.api import analytics as analytics_api
from app.api import questionnaires as questionnaires_api
from app.api import workflows as workflows_api

app = FastAPI(
    title="VISE Platform API",
    version="1.0.0",
    description="AI-powered portfolio management platform",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(clients.router)
app.include_router(documents.router)
app.include_router(dashboard.router)
app.include_router(users.router)
app.include_router(portfolios_api.router)
app.include_router(models_api.router)
app.include_router(rebalance_api.router)
app.include_router(tlh_api.router)
app.include_router(cashflow_api.router)
app.include_router(analytics_api.router)
app.include_router(questionnaires_api.router)
app.include_router(workflows_api.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "version": "1.0.0"}
