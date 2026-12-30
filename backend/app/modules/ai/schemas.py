"""Схеми AI-модуля. Поки тут лише налаштування офіціанта, які редагує адмін."""
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

Trigger = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]


class AiSettingsWrite(BaseModel):
    """PUT: повний набір налаштувань закладу. `triggers` замінюються всі разом."""
    model_config = ConfigDict(extra='forbid')

    tone_of_voice: Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)] | None = None
    check_allergies: bool = True
    forward_allergies_to_human: bool = True
    require_guest_confirmation: bool = True
    escalation_channel: Annotated[str, StringConstraints(strip_whitespace=True, max_length=50)] | None = None
    triggers: list[Trigger] = Field(default_factory=list, max_length=50)

    @field_validator('tone_of_voice', 'escalation_channel', mode='before')
    @classmethod
    def _blank_to_none(cls, value):
        return None if isinstance(value, str) and not value.strip() else value

    @field_validator('triggers')
    @classmethod
    def _dedupe(cls, value: list[str]) -> list[str]:
        return list(dict.fromkeys(value))


class AiSettingsRead(AiSettingsWrite):
    location_id: int
