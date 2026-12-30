"""Налаштування AI-офіціанта: по одному рядку на заклад плюс перелік ситуацій для передачі людині."""
from fastapi import Depends
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.db.models.ai_escalation_trigger import AiEscalationTrigger
from app.db.models.ai_setting import AiSetting
from app.db.models.location import Location
from app.dependencies import get_db
from app.modules.ai.schemas import AiSettingsRead, AiSettingsWrite

_FIELDS = (
    'tone_of_voice', 'check_allergies', 'forward_allergies_to_human', 'require_guest_confirmation',
    'escalation_channel',
)


class AiSettingsService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get(self, location_id: int) -> AiSettingsRead:
        """Якщо заклад ще не налаштований, віддаємо безпечні значення за замовчуванням, нічого не записуючи."""
        await self._require_location(location_id)
        row = await self._find(location_id)
        if row is None:
            return AiSettingsRead(location_id=location_id)
        triggers = await self.session.scalars(
            select(AiEscalationTrigger.trigger_text)
            .where(AiEscalationTrigger.ai_settings_id == row.id)
            .order_by(AiEscalationTrigger.id)
        )
        return AiSettingsRead(
            location_id=location_id, triggers=list(triggers), **{field: getattr(row, field) for field in _FIELDS},
        )

    async def save(self, location_id: int, data: AiSettingsWrite) -> AiSettingsRead:
        await self._require_location(location_id)
        row = await self._find(location_id)
        if row is None:
            row = AiSetting(location_id=location_id)
            self.session.add(row)
        for field in _FIELDS:
            setattr(row, field, getattr(data, field))
        await self.session.flush()
        await self.session.execute(delete(AiEscalationTrigger).where(AiEscalationTrigger.ai_settings_id == row.id))
        self.session.add_all(AiEscalationTrigger(ai_settings_id=row.id, trigger_text=t) for t in data.triggers)
        await self.session.commit()
        return await self.get(location_id)

    async def _find(self, location_id: int) -> AiSetting | None:
        return await self.session.scalar(select(AiSetting).where(AiSetting.location_id == location_id))

    async def _require_location(self, location_id: int) -> None:
        if await self.session.get(Location, location_id) is None:
            raise NotFoundError('Заклад не знайдено')


def get_ai_settings_service(session: AsyncSession = Depends(get_db)) -> AiSettingsService:
    return AiSettingsService(session)
