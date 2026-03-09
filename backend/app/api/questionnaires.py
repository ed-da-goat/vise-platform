import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.base import (
    Client,
    QuestionnaireTemplate,
    RiskQuestionnaire,
    RiskProfile,
    ModelPortfolio,
)
from app.schemas.questionnaire import (
    QuestionnaireTemplateResponse,
    QuestionnaireQuestion,
    QuestionOption,
    QuestionnaireSubmit,
    QuestionnaireResult,
    RiskQuestionnaireResponse,
)

router = APIRouter(prefix="/api/questionnaires", tags=["questionnaires"])


RISK_PROFILE_RANGES = [
    (1, 20, "conservative"),
    (21, 40, "moderate_conservative"),
    (41, 60, "moderate"),
    (61, 80, "moderate_aggressive"),
    (81, 100, "aggressive"),
]

# Mapping from risk profile to model portfolio name keywords
PROFILE_TO_MODEL = {
    "conservative": "Conservative",
    "moderate_conservative": "Moderate",
    "moderate": "Balanced",
    "moderate_aggressive": "Growth",
    "aggressive": "Aggressive",
}


def _score_to_risk_profile(score: int) -> str:
    for low, high, profile in RISK_PROFILE_RANGES:
        if low <= score <= high:
            return profile
    if score < 1:
        return "conservative"
    return "aggressive"


def _parse_template(template: QuestionnaireTemplate) -> QuestionnaireTemplateResponse:
    """Convert a QuestionnaireTemplate ORM object to a response schema."""
    raw_questions = template.questions or []
    parsed_questions = []
    for q in raw_questions:
        parsed_questions.append(
            QuestionnaireQuestion(
                id=q["id"],
                text=q["text"],
                options=[QuestionOption(**opt) for opt in q["options"]],
            )
        )
    return QuestionnaireTemplateResponse(
        id=template.id,
        name=template.name,
        description=template.description,
        questions=parsed_questions,
        scoring_logic=template.scoring_logic,
        is_default=template.is_default,
        created_at=template.created_at,
    )


@router.get("/templates", response_model=list[QuestionnaireTemplateResponse])
def list_templates(db: Session = Depends(get_db)):
    templates = db.query(QuestionnaireTemplate).all()
    return [_parse_template(t) for t in templates]


@router.get("/templates/{template_id}", response_model=QuestionnaireTemplateResponse)
def get_template(template_id: uuid.UUID, db: Session = Depends(get_db)):
    template = (
        db.query(QuestionnaireTemplate)
        .filter(QuestionnaireTemplate.id == template_id)
        .first()
    )
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return _parse_template(template)


@router.post("/submit", response_model=QuestionnaireResult)
def submit_questionnaire(payload: QuestionnaireSubmit, db: Session = Depends(get_db)):
    # Validate client exists
    client = db.query(Client).filter(Client.id == uuid.UUID(payload.client_id)).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    # Calculate raw score: sum of all response values
    raw_score = sum(payload.responses.values())

    # Get max possible score from the default template
    template = (
        db.query(QuestionnaireTemplate)
        .filter(QuestionnaireTemplate.is_default == True)
        .first()
    )
    if template and template.questions:
        max_score = sum(
            max(opt["value"] for opt in q["options"])
            for q in template.questions
        )
    else:
        # Fallback: assume 10 questions with max value 10 each
        max_score = 100

    # Normalize to 1-100
    normalized_score = max(1, min(100, round((raw_score / max_score) * 100)))

    # Map to risk profile
    risk_profile = _score_to_risk_profile(normalized_score)

    # Update client
    client.risk_tolerance_score = normalized_score
    client.risk_profile = RiskProfile(risk_profile)

    # Find matching model portfolio
    model_keyword = PROFILE_TO_MODEL.get(risk_profile, "Balanced")
    model = (
        db.query(ModelPortfolio)
        .filter(ModelPortfolio.name.ilike(f"%{model_keyword}%"))
        .filter(ModelPortfolio.is_active == True)
        .first()
    )
    recommended_name = model.name if model else None

    # Save questionnaire record
    questionnaire = RiskQuestionnaire(
        id=uuid.uuid4(),
        client_id=client.id,
        responses=payload.responses,
        calculated_score=normalized_score,
        risk_profile=RiskProfile(risk_profile),
        completed_at=datetime.now(timezone.utc),
    )
    db.add(questionnaire)
    db.commit()

    return QuestionnaireResult(
        client_id=payload.client_id,
        calculated_score=normalized_score,
        risk_profile=risk_profile,
        recommended_model_portfolio=recommended_name,
    )


@router.get("/client/{client_id}", response_model=list[RiskQuestionnaireResponse])
def get_client_questionnaires(client_id: uuid.UUID, db: Session = Depends(get_db)):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    records = (
        db.query(RiskQuestionnaire)
        .filter(RiskQuestionnaire.client_id == client_id)
        .order_by(RiskQuestionnaire.created_at.desc())
        .all()
    )
    return [RiskQuestionnaireResponse.model_validate(r) for r in records]
