from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import clients, documents, dashboard, users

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


@app.get("/api/health")
def health_check():
    return {"status": "ok", "version": "1.0.0"}
