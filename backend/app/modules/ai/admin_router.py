"""Налаштування AI-офіціанта (лише адмін). Чат для гостей з'явиться окремо в router.py."""
from fastapi import APIRouter, Depends

from app.core.params import IdPath
from app.db.enums import UserRole
from app.dependencies import require_roles
from app.modules.ai.schemas import AiSettingsRead, AiSettingsWrite
from app.modules.ai.services.settings import AiSettingsService, get_ai_settings_service

router = APIRouter(
    prefix='/admin/ai-settings', tags=['AI settings (admin)'], dependencies=[Depends(require_roles(UserRole.admin))],
)


@router.get('/{location_id}', response_model=AiSettingsRead)
async def get_settings(location_id: IdPath, service: AiSettingsService = Depends(get_ai_settings_service)):
    return await service.get(location_id)


@router.put('/{location_id}', response_model=AiSettingsRead, summary='Зберегти налаштування закладу повністю')
async def save_settings(
    location_id: IdPath, data: AiSettingsWrite, service: AiSettingsService = Depends(get_ai_settings_service),
):
    return await service.save(location_id, data)
