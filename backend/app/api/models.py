import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.base import ModelPortfolio, RiskProfile
from app.schemas.portfolios import ModelPortfolioCreate, ModelPortfolioResponse

router = APIRouter(prefix="/api/models", tags=["model-portfolios"])


@router.get("/", response_model=list[ModelPortfolioResponse])
def list_model_portfolios(db: Session = Depends(get_db)):
    models = (
        db.query(ModelPortfolio)
        .filter(ModelPortfolio.is_active.is_(True))
        .order_by(ModelPortfolio.name)
        .all()
    )
    return [ModelPortfolioResponse.model_validate(m) for m in models]


@router.get("/{model_id}", response_model=ModelPortfolioResponse)
def get_model_portfolio(model_id: uuid.UUID, db: Session = Depends(get_db)):
    model = db.query(ModelPortfolio).filter(ModelPortfolio.id == model_id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Model portfolio not found")
    return ModelPortfolioResponse.model_validate(model)


@router.post("/", response_model=ModelPortfolioResponse, status_code=201)
def create_model_portfolio(
    payload: ModelPortfolioCreate,
    db: Session = Depends(get_db),
):
    model = ModelPortfolio(
        id=uuid.uuid4(),
        name=payload.name,
        description=payload.description,
        risk_profile=RiskProfile(payload.risk_profile),
        target_allocations=payload.target_allocations,
        holdings=payload.holdings,
        factor_tilts=payload.factor_tilts,
        benchmark=payload.benchmark or "SPY",
        is_active=True,
    )
    db.add(model)
    db.commit()
    db.refresh(model)
    return ModelPortfolioResponse.model_validate(model)


@router.put("/{model_id}", response_model=ModelPortfolioResponse)
def update_model_portfolio(
    model_id: uuid.UUID,
    payload: ModelPortfolioCreate,
    db: Session = Depends(get_db),
):
    model = db.query(ModelPortfolio).filter(ModelPortfolio.id == model_id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Model portfolio not found")

    model.name = payload.name
    model.description = payload.description
    model.risk_profile = RiskProfile(payload.risk_profile)
    model.target_allocations = payload.target_allocations
    model.holdings = payload.holdings
    model.factor_tilts = payload.factor_tilts
    model.benchmark = payload.benchmark or "SPY"

    db.commit()
    db.refresh(model)
    return ModelPortfolioResponse.model_validate(model)


@router.delete("/{model_id}", status_code=204)
def delete_model_portfolio(model_id: uuid.UUID, db: Session = Depends(get_db)):
    model = db.query(ModelPortfolio).filter(ModelPortfolio.id == model_id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Model portfolio not found")

    model.is_active = False
    db.commit()
    return None
