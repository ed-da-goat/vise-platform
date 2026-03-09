import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class QuestionOption(BaseModel):
    value: int
    label: str


class QuestionnaireQuestion(BaseModel):
    id: int
    text: str
    options: list[QuestionOption]


class QuestionnaireTemplateResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: Optional[str] = None
    questions: list[QuestionnaireQuestion]
    scoring_logic: Optional[dict] = None
    is_default: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class QuestionnaireSubmit(BaseModel):
    client_id: str
    responses: dict[str, int]  # maps question_id (str) to selected value (int)


class QuestionnaireResult(BaseModel):
    client_id: str
    calculated_score: int
    risk_profile: str
    recommended_model_portfolio: Optional[str] = None


class RiskQuestionnaireResponse(BaseModel):
    id: uuid.UUID
    client_id: uuid.UUID
    responses: Optional[dict] = None
    calculated_score: Optional[int] = None
    risk_profile: Optional[str] = None
    completed_at: Optional[datetime] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
