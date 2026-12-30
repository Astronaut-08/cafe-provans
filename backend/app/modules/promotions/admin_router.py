"""Керування акціями (лише адмін). Гість бачить акції через GET /locations/{id}/promotions."""
from fastapi import APIRouter, Depends, status

from app.core.params import IdPath
from app.db.enums import UserRole
from app.dependencies import require_roles
from app.modules.promotions.admin_service import PromotionAdminService, get_promotion_admin_service
from app.modules.promotions.schemas import PromotionAdminRead, PromotionCreate, PromotionUpdate

router = APIRouter(
    prefix='/admin/promotions', tags=['Promotions (admin)'], dependencies=[Depends(require_roles(UserRole.admin))],
)


@router.get('', response_model=list[PromotionAdminRead], summary='Усі акції з чернетками й паузами')
async def list_promotions(service: PromotionAdminService = Depends(get_promotion_admin_service)):
    return await service.list()


@router.post('', response_model=PromotionAdminRead, status_code=status.HTTP_201_CREATED, summary='Створити акцію')
async def create_promotion(
    data: PromotionCreate, service: PromotionAdminService = Depends(get_promotion_admin_service),
):
    return await service.create(data)


@router.patch('/{promotion_id}', response_model=PromotionAdminRead, summary='Змінити акцію (лише передані поля)')
async def update_promotion(
    promotion_id: IdPath, data: PromotionUpdate,
    service: PromotionAdminService = Depends(get_promotion_admin_service),
):
    return await service.update(promotion_id, data)
