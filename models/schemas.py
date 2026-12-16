"""Structured-output contracts. Every LLM response must validate against one of these
before it is used; invalid JSON is rejected (and logged), never 'repaired' silently."""

from typing import Literal

from pydantic import BaseModel, Field


class SentimentResult(BaseModel):
    label: Literal["positive", "negative", "neutral"]
    score: float = Field(ge=0, le=1)
    model_id: str


class EntityMention(BaseModel):
    text: str
    kind: Literal["ORG", "PERSON", "TICKER", "MONEY", "DATE", "GPE", "OTHER"]
    ticker: str | None = None


class EventExtraction(BaseModel):
    """Template for Phase 2 evidence-backed signals - schema only, no logic."""

    event_type: str
    companies: list[str]
    evidence_quotes: list[str] = Field(max_length=5)
    source_urls: list[str]
    confidence: float = Field(ge=0, le=1)
