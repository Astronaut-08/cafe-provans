"""Керування акціями для адміна. Те, що бачить гість, рахує service.py: тут лише зберігання.

Видалення немає: на акцію можуть посилатися замовлення, тому її переводять у статус `archived`.
"""
from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence

from fastapi import Depends
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError, UnprocessableError
from app.db.enums import PromotionStatus
from app.db.models.promotion import Promotion
from app.db.models.promotion_item import PromotionItem
from app.db.models.promotion_location import PromotionLocation
from app.dependencies import get_db
from app.modules.promotions.schemas import (
    PromotionAdminRead, PromotionCreate, PromotionItemBrief, PromotionUpdate,
)

_PLAIN_FIELDS = (
    'title', 'description', 'status', 'custom_price', 'start_time', 'end_time', 'start_date', 'end_date',
    'show_on_home', 'pause_if_unavailable',
)


def _translate_integrity_error(exc: IntegrityError) -> Exception:
    text = str(exc.orig)
    if 'fk_promotion_items_dish_id_dishes' in text:
        return UnprocessableError('Страву не знайдено', code='dish_not_found')
    if 'fk_promotion_locations_location_id_locations' in text:
        return UnprocessableError('Заклад не знайдено', code='location_not_found')
    return exc


class PromotionAdminService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def list(self) -> list[PromotionAdminRead]:
        rows = await self.session.scalars(select(Promotion).order_by(Promotion.id))
        return await self._to_read(rows.all())

    async def create(self, data: PromotionCreate) -> PromotionAdminRead:
        promotion = Promotion(
            **data.model_dump(include=set(_PLAIN_FIELDS)), auto_calculate_price=data.custom_price is None,
        )
        self._check(promotion, has_items=bool(data.items), has_locations=bool(data.location_ids))
        self.session.add(promotion)
        try:
            await self.session.flush()
            self._add_items(promotion.id, data.items)
            self._add_locations(promotion.id, data.location_ids)
            await self.session.commit()
        except IntegrityError as exc:
            await self.session.rollback()
            raise _translate_integrity_error(exc)
        return (await self._to_read([promotion]))[0]

    async def update(self, promotion_id: int, data: PromotionUpdate) -> PromotionAdminRead:
        promotion = await self.session.get(Promotion, promotion_id)
        if promotion is None:
            raise NotFoundError('Акцію не знайдено')
        current = (await self._to_read([promotion]))[0]

        for field in data.model_fields_set & set(_PLAIN_FIELDS):
            setattr(promotion, field, getattr(data, field))
        promotion.auto_calculate_price = promotion.custom_price is None
        self._check(
            promotion,
            has_items=bool(data.items if data.items is not None else current.items),
            has_locations=bool(data.location_ids if data.location_ids is not None else current.location_ids),
        )
        try:
            if data.items is not None:
                await self.session.execute(delete(PromotionItem).where(PromotionItem.promotion_id == promotion.id))
                self._add_items(promotion.id, data.items)
            if data.location_ids is not None:
                await self.session.execute(
                    delete(PromotionLocation).where(PromotionLocation.promotion_id == promotion.id)
                )
                self._add_locations(promotion.id, data.location_ids)
            await self.session.commit()
        except IntegrityError as exc:
            await self.session.rollback()
            raise _translate_integrity_error(exc)
        return (await self._to_read([promotion]))[0]

    def _check(self, promotion: Promotion, *, has_items: bool, has_locations: bool) -> None:
        """Правила, які залежать від кількох полів одразу, тому перевіряються на підсумковому стані."""
        if promotion.start_date and promotion.end_date and promotion.start_date > promotion.end_date:
            raise UnprocessableError('Дата початку пізніша за дату завершення', code='dates_order')
        if promotion.status == PromotionStatus.active and not (has_items and has_locations):
            raise UnprocessableError(
                'Щоб опублікувати, додайте страви й оберіть хоча б один заклад', code='promotion_incomplete',
            )

    def _add_items(self, promotion_id: int, items) -> None:
        self.session.add_all(
            PromotionItem(promotion_id=promotion_id, dish_id=i.dish_id, quantity=i.quantity) for i in items
        )

    def _add_locations(self, promotion_id: int, location_ids: list[int]) -> None:
        self.session.add_all(PromotionLocation(promotion_id=promotion_id, location_id=i) for i in location_ids)

    async def _to_read(self, promotions: Sequence[Promotion]) -> list[PromotionAdminRead]:
        ids = [p.id for p in promotions]
        items: dict[int, list[PromotionItemBrief]] = defaultdict(list)
        locations: dict[int, list[int]] = defaultdict(list)
        if ids:
            rows = await self.session.scalars(
                select(PromotionItem).where(PromotionItem.promotion_id.in_(ids)).order_by(PromotionItem.id)
            )
            for row in rows:
                items[row.promotion_id].append(PromotionItemBrief(dish_id=row.dish_id, quantity=row.quantity))
            rows = await self.session.scalars(
                select(PromotionLocation).where(PromotionLocation.promotion_id.in_(ids))
                .order_by(PromotionLocation.location_id)
            )
            for row in rows:
                locations[row.promotion_id].append(row.location_id)
        return [
            PromotionAdminRead(
                id=p.id, **{field: getattr(p, field) for field in _PLAIN_FIELDS},
                location_ids=locations[p.id], items=items[p.id], created_at=p.created_at,
            )
            for p in promotions
        ]


def get_promotion_admin_service(session: AsyncSession = Depends(get_db)) -> PromotionAdminService:
    return PromotionAdminService(session)
