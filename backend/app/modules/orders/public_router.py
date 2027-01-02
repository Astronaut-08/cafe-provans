"""Замовлення з сайту для гостя БЕЗ входу: `POST /api/v1/locations/{id}/orders`.

Ендпоінт відкритий для всіх, тому він навмисно вузький:
- у відповіді лише номер і сума (жодних id, статусів, телефонів чи позицій);
- у тілі немає ні закладу (він в адресі), ні нотаток персоналу, ні джерела: source завжди `website`;
- ціни, доставку й суму рахує сервер тим самим кодом, що й для офіціанта;
- заклад має бути відкритий, а запит захищений від дубля заголовком `Idempotency-Key`.
"""
from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Header, Response, status

from app.core.params import IdPath
from app.dependencies import get_now
from app.modules.orders.schemas import PublicOrderCreate, PublicOrderPlaced
from app.modules.orders.service import OrderService, get_order_service

router = APIRouter(prefix='/locations/{location_id}/orders', tags=['Orders (website)'])

# Випадковий рядок, який сайт вигадує один раз на «одне замовлення» (crypto.randomUUID() підходить).
# Літери, цифри, дефіс і підкреслення: такий ключ безпечно класти в логи й базу.
IdempotencyKey = Annotated[
    str,
    Header(
        alias='Idempotency-Key', min_length=8, max_length=64, pattern=r'^[A-Za-z0-9_-]+$',
        description='Унікальний ключ замовлення (8-64 символи). Повтор із тим самим ключем і тілом не створює '
                    'друге замовлення, а повертає перше (з заголовком Idempotent-Replay: true).',
    ),
]


@router.post(
    '', response_model=PublicOrderPlaced, status_code=status.HTTP_201_CREATED,
    summary='Замовлення з сайту (без входу)',
    responses={
        409: {'description': 'Ключ Idempotency-Key уже використано для іншого замовлення (idempotency_key_reused)'},
        422: {'description': 'Заклад зачинений (location_closed), позицій немає в наявності (invalid_items), '
                             'доставка недоступна (delivery_unavailable) чи сума менша за мінімум (below_minimum_order)'},
    },
)
async def place_order(
    location_id: IdPath,
    data: PublicOrderCreate,
    response: Response,
    idempotency_key: IdempotencyKey,
    now: datetime = Depends(get_now),
    service: OrderService = Depends(get_order_service),
):
    """Самовивіз: без `delivery`. Доставка: `delivery` з містом, вулицею й будинком; зону визначає сервер за
    адресою, а сума має бути не меншою за мінімум зони. Оплата на місці: `cash` або `terminal`."""
    placed = await service.create_public(location_id, data, idempotency_key, now)
    if placed.replayed:
        response.headers['Idempotent-Replay'] = 'true'
    return PublicOrderPlaced(order_number=placed.order_number, total_price=placed.total_price)
