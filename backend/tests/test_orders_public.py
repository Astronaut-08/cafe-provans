"""Замовлення з сайту без входу: POST /api/v1/locations/{id}/orders.

Що перевіряємо:
- той самий код цін і доставки, що й для офіціанта (паритет), але source = website і відповідь лише з номером і сумою;
- відмова, коли заклад зачинений (із часовим поясом, нічним вікном і межами вікна);
- захист від подвійного натискання: Idempotency-Key, повтор, чужий ключ, гонка двох запитів;
- нові поля замовлення (коментар гостя, прибори) у картці й на кухні;
- обмеження самої БД (унікальний ключ у межах закладу, довжина коментаря).
"""
import uuid
from datetime import UTC, datetime, time

import pytest
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.enums import FulfillmentType, OrderSource, OrderStatus, PaymentStatus
from app.db.models.customer import Customer
from app.db.models.order import Order
from app.db.models.order_item import OrderItem
from app.db.models.order_status_history import OrderStatusHistory
from app.db.models.payment import Payment
from app.modules.orders.idempotency import request_fingerprint
from app.modules.orders.schemas import PublicOrderCreate
from app.modules.orders.service import OrderService
from tests.factories import bearer, make_location, make_promotion, set_dish_location
from tests.orders_world import build_world, delivery_payload, pickup_payload

NOW = datetime(2026, 11, 20, 12, 0, tzinfo=UTC)   # п'ятниця, 14:00 у Києві (UTC+2)


@pytest.fixture
async def w(db_session, set_now):
    set_now(NOW)
    return await build_world(db_session, NOW)


def public_body(items, **kwargs) -> dict:
    """Тіло замовлення з сайту: як для офіціанта, але без location_id (заклад іде в адресі запиту)."""
    body = pickup_payload(0, items, **kwargs)
    del body['location_id']
    return body


def public_delivery_body(items, **kwargs) -> dict:
    body = delivery_payload(0, items, **kwargs)
    del body['location_id']
    return body


def new_key() -> str:
    return uuid.uuid4().hex


async def place(client, location_id, body, *, key=None, headers=None):
    """POST без входу. key=None: свіжий унікальний ключ; key=False: без заголовка взагалі."""
    sent = dict(headers or {})
    if key is not False:
        sent['Idempotency-Key'] = key or new_key()
    return await client.post(f'/api/v1/locations/{location_id}/orders', json=body, headers=sent)


async def count(db, model) -> int:
    return await db.scalar(select(func.count()).select_from(model))


async def order_by_number(db, number) -> Order:
    return await db.scalar(select(Order).where(Order.order_number == number).execution_options(populate_existing=True))


async def set_hours(db, location, opening, closing, timezone=None) -> None:
    location.opening_time, location.closing_time = opening, closing
    if timezone is not None:
        location.timezone = timezone
    await db.commit()


def at(hour, minute=0, *, day=20) -> datetime:
    """Момент за київським часом (у листопаді UTC+2) як aware-UTC."""
    return datetime(2026, 11, day, hour - 2, minute, tzinfo=UTC) if hour >= 2 else \
        datetime(2026, 11, day - 1, hour + 22, minute, tzinfo=UTC)


# ---------- успішне замовлення ----------

async def test_guest_pickup_order_without_login(client, db_session, w):
    r = await place(client, w.l1.id, public_body([(w.pizza.id, 2), (w.cola.id, 1)], name='Марія'))
    assert r.status_code == 201, r.text
    body = r.json()
    assert set(body) == {'order_number', 'total_price'}                 # лише номер і сума
    assert body['total_price'] == 450.0
    assert body['order_number'].startswith('PR-') and len(body['order_number']) == 9

    order = await order_by_number(db_session, body['order_number'])
    assert order.source is OrderSource.website
    assert (order.status, order.payment_status) == (OrderStatus.new, PaymentStatus.pending)
    assert order.fulfillment_type is FulfillmentType.pickup and order.location_id == w.l1.id
    assert (order.subtotal_price, order.delivery_price, order.total_price) == (450, 0, 450)
    assert order.staff_notes is None and order.delivery_address is None and order.delivery_zone_id is None
    assert order.order_number == f'PR-{order.id:06d}'


async def test_website_order_has_items_payment_history_and_customer(client, db_session, w):
    r = await place(client, w.l1.id, public_body([(w.pizza.id, 2), (w.cola.id, 1)], name='Марія', method='terminal'))
    order = await order_by_number(db_session, r.json()['order_number'])

    items = (await db_session.scalars(select(OrderItem).where(OrderItem.order_id == order.id).order_by(OrderItem.id))).all()
    assert [(i.name, i.unit_price, i.quantity) for i in items] == [('Маргарита', 200, 2), ('Кола', 50, 1)]
    payment = await db_session.scalar(select(Payment).where(Payment.order_id == order.id))
    assert (payment.provider, payment.amount, payment.status) == ('terminal', 450, PaymentStatus.pending)
    history = (await db_session.scalars(select(OrderStatusHistory).where(OrderStatusHistory.order_id == order.id))).all()
    assert [(h.status, h.changed_by) for h in history] == [(OrderStatus.new, None)]      # гість: автора-працівника немає
    customer = await db_session.get(Customer, order.customer_id)
    assert (customer.phone, customer.full_name) == ('+380671234567', 'Марія')


async def test_no_token_is_needed_and_a_bad_one_does_not_matter(client, w):
    # публічний ендпоінт токен навіть не дивиться
    r = await place(client, w.l1.id, public_body([(w.cola.id, 1)]), headers={'Authorization': 'Bearer garbage'})
    assert r.status_code == 201


async def test_location_price_override_is_used(client, w):
    r = await place(client, w.l2.id, public_body([(w.pizza.id, 1)]))
    assert r.status_code == 201 and r.json()['total_price'] == 250.0


async def test_promotion_can_be_ordered(client, db_session, w):
    promo = await make_promotion(db_session, 'Сет', locations=[w.l1], items=[(w.pizza, 1), (w.cola, 1)], price='220')
    body = public_body([])
    body['items'] = [{'promotion_id': promo.id, 'quantity': 2}]
    r = await place(client, w.l1.id, body)
    assert r.status_code == 201 and r.json()['total_price'] == 440.0


async def test_guest_delivery_order(client, db_session, w):
    body = public_delivery_body([(w.pizza.id, 2)])
    body['delivery']['details'] = 'під\'їзд 2'
    r = await place(client, w.l1.id, body)
    assert r.status_code == 201, r.text
    order = await order_by_number(db_session, r.json()['order_number'])
    assert order.fulfillment_type is FulfillmentType.delivery
    assert order.delivery_address == 'Болехів, вул. Шевченка, 5 (під\'їзд 2)'
    assert (order.delivery_price, order.total_price) == (0, 400)         # доставка безкоштовна
    assert order.delivery_zone_id == w.zone.id


async def test_existing_customer_keeps_the_saved_name(client, db_session, w):
    await place(client, w.l1.id, public_body([(w.cola.id, 1)], name='Марія'))
    await place(client, w.l1.id, public_body([(w.cola.id, 1)], name='Машка'))      # друге замовлення, інше імʼя
    customers = (await db_session.scalars(select(Customer))).all()
    assert [(c.phone, c.full_name) for c in customers] == [('+380671234567', 'Марія')]
    assert await count(db_session, Order) == 2


# ---------- паритет зі створенням від персоналу ----------

def _price_parts(order: Order) -> tuple:
    return order.subtotal_price, order.delivery_price, order.total_price, order.delivery_address, order.delivery_zone_id


@pytest.mark.parametrize('kind', ['pickup', 'delivery', 'promotion', 'override'])
async def test_website_and_waiter_get_identical_prices(client, db_session, w, kind):
    promo = await make_promotion(db_session, 'Сет', locations=[w.l1, w.l2], items=[(w.pizza, 1)])
    location, headers = (w.l2, w.h.waiter2) if kind == 'override' else (w.l1, w.h.waiter)
    if kind == 'delivery':
        body = public_delivery_body([(w.pizza.id, 2), (w.cola.id, 1)])
    else:
        body = public_body([(w.pizza.id, 2), (w.cola.id, 1)] if kind == 'pickup' else [(w.pizza.id, 3)])
        if kind == 'promotion':
            body['items'] = [{'promotion_id': promo.id, 'quantity': 3}]
        if kind == 'override':
            body['items'] = [{'dish_id': w.pizza.id, 'quantity': 3}]

    from_site = await place(client, location.id, body)
    from_staff = await client.post('/api/v1/orders', json={**body, 'location_id': location.id}, headers=headers)
    assert from_site.status_code == from_staff.status_code == 201, (from_site.text, from_staff.text)

    site_order = await order_by_number(db_session, from_site.json()['order_number'])
    staff_order = await order_by_number(db_session, from_staff.json()['order_number'])
    assert _price_parts(site_order) == _price_parts(staff_order)
    assert from_site.json()['total_price'] == from_staff.json()['total_price']
    site_items = (await db_session.scalars(select(OrderItem).where(OrderItem.order_id == site_order.id).order_by(OrderItem.id))).all()
    staff_items = (await db_session.scalars(select(OrderItem).where(OrderItem.order_id == staff_order.id).order_by(OrderItem.id))).all()
    assert [(i.name, i.unit_price, i.quantity) for i in site_items] == [(i.name, i.unit_price, i.quantity) for i in staff_items]
    assert (site_order.source, staff_order.source) == (OrderSource.website, OrderSource.waiter)


@pytest.mark.parametrize(('make_body', 'code', 'details'), [
    pytest.param(
        lambda w: public_delivery_body([(w.pizza.id, 1), (w.cola.id, 3)]), 'below_minimum_order',
        {'zone': 'green', 'min_order_amount': 400.0, 'subtotal': 350.0}, id='below_minimum',
    ),
    pytest.param(
        lambda w: public_delivery_body([(w.pizza.id, 3)], city='Київ'), 'delivery_unavailable',
        {'reason': 'outside_zones'}, id='outside_zones',
    ),
    pytest.param(lambda w: public_body([(w.free.id, 1)]), 'order_total_zero', None, id='zero_total'),
    pytest.param(lambda w: public_body([(w.gold.id, 11)]), 'order_too_large', None, id='too_large'),
])
async def test_website_rejects_what_the_waiter_is_rejected_for(client, db_session, w, make_body, code, details):
    r = await place(client, w.l1.id, make_body(w))
    assert r.status_code == 422
    assert r.json()['error']['code'] == code
    if details is not None:
        assert r.json()['error']['details'] == details
    assert await count(db_session, Order) == 0 and await count(db_session, Payment) == 0


async def test_delivery_where_no_zones_are_configured(client, w):
    r = await place(client, w.l2.id, public_delivery_body([(w.pizza.id, 3)], city='Велика Турʼя'))
    assert r.status_code == 422 and r.json()['error']['details'] == {'reason': 'not_configured'}


async def test_invalid_items_are_reported_all_together(client, db_session, w):
    body = public_body([])
    body['items'] = [
        {'dish_id': 999_999, 'quantity': 1}, {'dish_id': w.pasta.id, 'quantity': 1},     # немає / інший заклад
        {'dish_id': w.off.id, 'quantity': 1}, {'dish_id': w.stopped.id, 'quantity': 1},  # зняті з продажу
        {'dish_id': w.cola.id, 'quantity': 1},                                           # ця нормальна
    ]
    r = await place(client, w.l1.id, body)
    assert r.status_code == 422 and r.json()['error']['code'] == 'invalid_items'
    assert [(d['dish_id'], d['reason']) for d in r.json()['error']['details']] == [
        (999_999, 'not_found'), (w.pasta.id, 'not_in_menu'), (w.off.id, 'unavailable'), (w.stopped.id, 'unavailable'),
    ]
    assert await count(db_session, Order) == 0


async def test_promotion_of_another_location_is_rejected(client, db_session, w):
    elsewhere = await make_promotion(db_session, 'Лише заклад 2', locations=[w.l2], items=[(w.pizza, 1)])
    body = public_body([])
    body['items'] = [{'promotion_id': elsewhere.id}]
    r = await place(client, w.l1.id, body)
    assert r.status_code == 422 and r.json()['error']['code'] == 'invalid_items'


@pytest.mark.parametrize('location_id', [999_999, 'inactive'])
async def test_unknown_and_inactive_location_is_404(client, db_session, w, location_id):
    if location_id == 'inactive':
        location_id = (await make_location(db_session, 'Закритий назавжди', active=False)).id
    r = await place(client, location_id, public_body([(w.cola.id, 1)]))
    assert r.status_code == 404 and r.json()['error']['code'] == 'not_found'
    assert await count(db_session, Order) == 0


async def test_dish_of_another_location_is_not_orderable_here(client, w):
    r = await place(client, w.l1.id, public_body([(w.pasta.id, 1)]))      # паста є лише в закладі 2
    assert r.status_code == 422 and r.json()['error']['details'][0]['reason'] == 'not_in_menu'


# ---------- перевірка тіла запиту ----------

@pytest.mark.parametrize('change', [
    pytest.param(lambda b: b.update(location_id=1), id='location_id'),
    pytest.param(lambda b: b.update(staff_notes='VIP'), id='staff_notes'),
    pytest.param(lambda b: b.update(source='waiter'), id='source'),
    pytest.param(lambda b: b.update(total_price=1), id='total_price'),
    pytest.param(lambda b: b['items'][0].update(unit_price=1), id='unit_price'),
    pytest.param(lambda b: b.update(delivery={'city': 'Болехів', 'street': 'вул. Шевченка', 'building': '5'}), id='pickup_with_address'),
    pytest.param(lambda b: b.update(fulfillment_type='delivery'), id='delivery_without_address'),
    pytest.param(lambda b: b.update(fulfillment_type='teleport'), id='unknown_fulfillment'),
    pytest.param(lambda b: b.update(items=[]), id='empty_items'),
    pytest.param(lambda b: b['items'][0].update(quantity=0), id='quantity_zero'),
    pytest.param(lambda b: b['items'][0].update(quantity=51), id='quantity_too_big'),
    pytest.param(lambda b: b['items'][0].update(promotion_id=1), id='dish_and_promotion'),
    pytest.param(lambda b: b['items'][0].update(dish_id=None), id='no_dish_no_promotion'),
    pytest.param(lambda b: b['customer'].update(phone='12345'), id='bad_phone'),
    pytest.param(lambda b: b['customer'].pop('phone'), id='no_phone'),
    pytest.param(lambda b: b.update(payment_method='bitcoin'), id='bad_payment_method'),
    pytest.param(lambda b: b.pop('payment_method'), id='no_payment_method'),
    pytest.param(lambda b: b.update(customer_comment='а' * 1001), id='comment_too_long'),
    pytest.param(lambda b: b.update(cutlery='так, звісно'), id='cutlery_not_a_bool'),
])
async def test_invalid_body_is_rejected_and_nothing_is_saved(client, db_session, w, change):
    body = public_body([(w.cola.id, 1)])
    change(body)
    r = await place(client, w.l1.id, body)
    assert r.status_code == 422 and r.json()['error']['code'] == 'validation_error', r.text
    assert await count(db_session, Order) == 0 and await count(db_session, Customer) == 0


# ---------- нові поля: коментар гостя й прибори ----------

async def test_comment_and_cutlery_are_saved(client, db_session, w):
    r = await place(client, w.l1.id, public_body([(w.cola.id, 1)], customer_comment='  Без цибулі, будь ласка  ', cutlery=True))
    order = await order_by_number(db_session, r.json()['order_number'])
    assert order.customer_comment == 'Без цибулі, будь ласка'        # зайві пробіли по краях прибрано
    assert order.cutlery is True


async def test_comment_and_cutlery_default_to_nothing(client, db_session, w):
    r = await place(client, w.l1.id, public_body([(w.cola.id, 1)]))
    order = await order_by_number(db_session, r.json()['order_number'])
    assert order.customer_comment is None and order.cutlery is False


@pytest.mark.parametrize('blank', ['', '   ', None])
async def test_blank_comment_is_stored_as_null(client, db_session, w, blank):
    r = await place(client, w.l1.id, public_body([(w.cola.id, 1)], customer_comment=blank))
    assert (await order_by_number(db_session, r.json()['order_number'])).customer_comment is None


async def test_comment_of_exactly_the_limit_is_accepted(client, db_session, w):
    r = await place(client, w.l1.id, public_body([(w.cola.id, 1)], customer_comment='а' * 1000))
    assert r.status_code == 201
    assert len((await order_by_number(db_session, r.json()['order_number'])).customer_comment) == 1000


async def test_comment_is_plain_text_and_kept_as_is(client, db_session, w):
    text = '<b>привіт</b> & "лапки"\nдруга стрічка'
    r = await place(client, w.l1.id, public_body([(w.cola.id, 1)], customer_comment=text))
    assert (await order_by_number(db_session, r.json()['order_number'])).customer_comment == text


# ---------- відмова, коли заклад зачинений ----------

async def test_closed_location_refuses_the_order(client, db_session, w, set_now):
    await set_hours(db_session, w.l1, time(10), time(22))
    set_now(at(23, 30))
    r = await place(client, w.l1.id, public_body([(w.cola.id, 1)]))
    assert r.status_code == 422
    error = r.json()['error']
    assert error['code'] == 'location_closed'
    assert error['details'] == {'opening_time': '10:00', 'closing_time': '22:00'}
    assert error['message'] == 'Заклад зараз зачинений. Працюємо з 10:00 до 22:00'
    assert await count(db_session, Order) == 0 and await count(db_session, Customer) == 0


async def test_open_location_accepts_the_order(client, db_session, w):
    await set_hours(db_session, w.l1, time(10), time(22))       # зараз 14:00
    assert (await place(client, w.l1.id, public_body([(w.cola.id, 1)]))).status_code == 201


@pytest.mark.parametrize(('moment', 'accepted'), [
    pytest.param(at(10, 0), True, id='opening_minute_is_open'),
    pytest.param(at(9, 59), False, id='minute_before_opening'),
    pytest.param(at(21, 59), True, id='last_minute_open'),
    pytest.param(at(22, 0), False, id='closing_minute_is_closed'),
    pytest.param(at(3, 0), False, id='night'),
])
async def test_hours_window_boundaries(client, db_session, w, set_now, moment, accepted):
    await set_hours(db_session, w.l1, time(10), time(22))
    set_now(moment)
    r = await place(client, w.l1.id, public_body([(w.cola.id, 1)]))
    assert r.status_code == (201 if accepted else 422)


@pytest.mark.parametrize(('moment', 'accepted'), [
    pytest.param(at(23, 30), True, id='before_midnight'),
    pytest.param(at(1, 0, day=21), True, id='after_midnight'),
    pytest.param(at(2, 0, day=21), False, id='closing_time'),
    pytest.param(at(14, 0), False, id='afternoon'),
])
async def test_overnight_hours(client, db_session, w, set_now, moment, accepted):
    await set_hours(db_session, w.l1, time(22), time(2))
    set_now(moment)
    assert (await place(client, w.l1.id, public_body([(w.cola.id, 1)]))).status_code == (201 if accepted else 422)


async def test_opening_hours_use_the_location_timezone(client, db_session, w):
    # зараз 12:00 UTC = 21:00 у Токіо: при графіку 10:00-20:00 там уже зачинено (у Києві було б відкрито)
    await set_hours(db_session, w.l1, time(10), time(20), timezone='Asia/Tokyo')
    r = await place(client, w.l1.id, public_body([(w.cola.id, 1)]))
    assert r.status_code == 422 and r.json()['error']['code'] == 'location_closed'


async def test_round_the_clock_location_is_never_closed(client, db_session, w, set_now):
    await set_hours(db_session, w.l1, time(0), time(0))          # 00:00 до 00:00: цілодобово
    set_now(at(4, 0))
    assert (await place(client, w.l1.id, public_body([(w.cola.id, 1)]))).status_code == 201


@pytest.mark.parametrize(('opening', 'closing'), [(None, None), (time(10), None), (None, time(22))])
async def test_unknown_hours_do_not_block_orders(client, db_session, w, set_now, opening, closing):
    await set_hours(db_session, w.l1, opening, closing)          # графік не заданий повністю: невідомо, а не «зачинено»
    set_now(at(4, 0))
    assert (await place(client, w.l1.id, public_body([(w.cola.id, 1)]))).status_code == 201


async def test_order_is_refused_exactly_when_the_public_api_says_closed(client, db_session, w, set_now):
    await set_hours(db_session, w.l1, time(10), time(22))
    for moment in (at(9, 0), at(12, 0), at(22, 30)):
        set_now(moment)
        shown = (await client.get(f'/api/v1/locations/{w.l1.id}')).json()['is_open_now']
        r = await place(client, w.l1.id, public_body([(w.cola.id, 1)]))
        assert (r.status_code == 201) is shown


async def test_closed_location_only_checks_its_own_hours(client, db_session, w, set_now):
    await set_hours(db_session, w.l1, time(10), time(22))        # заклад 1 вночі зачинений, заклад 2 без графіка
    set_now(at(23, 30))
    assert (await place(client, w.l1.id, public_body([(w.cola.id, 1)]))).status_code == 422
    assert (await place(client, w.l2.id, public_body([(w.pasta.id, 1)]))).status_code == 201


async def test_staff_may_still_create_an_order_when_the_location_is_closed(client, db_session, w, set_now):
    await set_hours(db_session, w.l1, time(10), time(22))
    late = at(23, 30)
    set_now(late)
    headers = bearer(w.waiter, late)      # токен працівника видано на «пізній» момент, інакше він уже прострочений
    r = await client.post('/api/v1/orders', json=pickup_payload(w.l1.id, [(w.cola.id, 1)]), headers=headers)
    assert r.status_code == 201           # працівник приймає передзамовлення й у неробочий час


async def test_closed_check_comes_before_pricing(client, db_session, w, set_now):
    await set_hours(db_session, w.l1, time(10), time(22))
    set_now(at(23, 30))
    r = await place(client, w.l1.id, public_body([(w.off.id, 1)]))      # і позиції погані, але спершу «зачинено»
    assert r.json()['error']['code'] == 'location_closed'


# ---------- захист від подвійного натискання ----------

async def test_double_submit_creates_one_order(client, db_session, w):
    body = public_body([(w.pizza.id, 2), (w.cola.id, 1)], name='Марія')
    key = new_key()
    first = await place(client, w.l1.id, body, key=key)
    second = await place(client, w.l1.id, body, key=key)

    assert first.status_code == second.status_code == 201
    assert second.json() == first.json()
    assert 'idempotent-replay' not in first.headers
    assert second.headers['idempotent-replay'] == 'true'
    assert await count(db_session, Order) == 1
    assert await count(db_session, OrderItem) == 2
    assert await count(db_session, Payment) == 1
    assert await count(db_session, OrderStatusHistory) == 1


async def test_many_repeats_still_one_order(client, db_session, w):
    body = public_body([(w.cola.id, 1)])
    key = new_key()
    answers = [await place(client, w.l1.id, body, key=key) for _ in range(5)]
    assert {r.json()['order_number'] for r in answers} == {answers[0].json()['order_number']}
    assert await count(db_session, Order) == 1


async def test_same_order_written_differently_is_still_a_repeat(client, db_session, w):
    key = new_key()
    first = await place(client, w.l1.id, public_body([(w.cola.id, 1)], phone='067 123 45 67', customer_comment='  привіт '), key=key)
    second = await place(client, w.l1.id, public_body([(w.cola.id, 1)], phone='+380671234567', customer_comment='привіт'), key=key)
    assert second.status_code == 201 and second.json() == first.json()
    assert await count(db_session, Order) == 1


async def test_two_keys_make_two_orders(client, db_session, w):
    body = public_body([(w.cola.id, 1)])
    first = await place(client, w.l1.id, body)
    second = await place(client, w.l1.id, body)      # гість свідомо замовив удруге: інший ключ
    assert first.json()['order_number'] != second.json()['order_number']
    assert 'idempotent-replay' not in second.headers
    assert await count(db_session, Order) == 2


@pytest.mark.parametrize('change', [
    pytest.param(lambda b: b['items'][0].update(quantity=2), id='quantity'),
    pytest.param(lambda b: b['items'].append({'dish_id': 1, 'quantity': 1}), id='extra_item'),
    pytest.param(lambda b: b['customer'].update(phone='0501234567'), id='phone'),
    pytest.param(lambda b: b.update(payment_method='terminal'), id='payment_method'),
    pytest.param(lambda b: b.update(cutlery=True), id='cutlery'),
    pytest.param(lambda b: b.update(customer_comment='інше'), id='comment'),
])
async def test_same_key_with_a_different_body_is_a_conflict(client, db_session, w, change):
    key = new_key()
    body = public_body([(w.cola.id, 1)])
    assert (await place(client, w.l1.id, body, key=key)).status_code == 201
    changed = public_body([(w.cola.id, 1)])
    change(changed)
    r = await place(client, w.l1.id, changed, key=key)
    assert r.status_code == 409 and r.json()['error']['code'] == 'idempotency_key_reused'
    assert await count(db_session, Order) == 1


async def test_key_is_scoped_to_the_location(client, db_session, w):
    key = new_key()
    first = await place(client, w.l1.id, public_body([(w.cola.id, 1)]), key=key)
    second = await place(client, w.l2.id, public_body([(w.pasta.id, 1)]), key=key)      # той самий ключ в іншому закладі
    assert first.status_code == second.status_code == 201
    assert 'idempotent-replay' not in second.headers
    assert await count(db_session, Order) == 2


async def test_failed_attempt_does_not_burn_the_key(client, db_session, w):
    key = new_key()
    bad = await place(client, w.l1.id, public_body([(w.off.id, 1)]), key=key)
    assert bad.status_code == 422
    good = await place(client, w.l1.id, public_body([(w.cola.id, 1)]), key=key)        # виправили кошик, той самий ключ
    assert good.status_code == 201 and 'idempotent-replay' not in good.headers
    assert await count(db_session, Order) == 1


async def test_repeat_returns_the_original_even_after_the_location_closed(client, db_session, w, set_now):
    await set_hours(db_session, w.l1, time(10), time(22))
    body = public_body([(w.cola.id, 1)])
    key = new_key()
    first = await place(client, w.l1.id, body, key=key)
    assert first.status_code == 201
    set_now(at(23, 30))                                       # за мить заклад зачинився
    again = await place(client, w.l1.id, body, key=key)       # відповідь не дійшла, гість повторює
    assert again.status_code == 201 and again.json() == first.json()
    assert (await place(client, w.l1.id, body)).status_code == 422     # а нове замовлення вже ні


async def test_repeat_returns_the_original_even_when_the_dish_is_gone_now(client, db_session, w):
    body = public_body([(w.cola.id, 1)])
    key = new_key()
    first = await place(client, w.l1.id, body, key=key)
    await set_dish_location(db_session, w.cola, w.l1, available=False)      # колу щойно поставили в стоп-лист
    again = await place(client, w.l1.id, body, key=key)
    assert again.status_code == 201 and again.json() == first.json()
    assert (await place(client, w.l1.id, body)).status_code == 422


async def test_repeat_of_a_cancelled_order_returns_it_too(client, db_session, w):
    body = public_body([(w.cola.id, 1)])
    key = new_key()
    first = await place(client, w.l1.id, body, key=key)
    order = await order_by_number(db_session, first.json()['order_number'])
    order.status = OrderStatus.cancelled
    await db_session.commit()
    again = await place(client, w.l1.id, body, key=key)
    assert again.json() == first.json() and again.headers['idempotent-replay'] == 'true'
    assert await count(db_session, Order) == 1


async def test_repeat_of_an_inactive_location_is_404_not_a_leak(client, db_session, w):
    body = public_body([(w.cola.id, 1)])
    key = new_key()
    await place(client, w.l1.id, body, key=key)
    w.l1.is_active = False
    await db_session.commit()
    assert (await place(client, w.l1.id, body, key=key)).status_code == 404


async def test_the_race_loser_gets_the_winners_order(client, db_session, w, monkeypatch):
    """Два запити з одним ключем одночасно: обидва не бачать замовлення, а база пускає лише один запис.
    Програвший не падає з 500, а віддає те, що записав переможець."""
    body = public_body([(w.cola.id, 1)])
    key = new_key()
    winner = await place(client, w.l1.id, body, key=key)

    real = OrderService._find_by_key
    calls = []

    async def blind_at_first(self, location_id, idempotency_key):
        calls.append(idempotency_key)
        return None if len(calls) == 1 else await real(self, location_id, idempotency_key)

    monkeypatch.setattr(OrderService, '_find_by_key', blind_at_first)
    loser = await place(client, w.l1.id, body, key=key)

    assert len(calls) == 2                                    # пошук, зіткнення з індексом, пошук переможця
    assert loser.status_code == 201 and loser.json() == winner.json()
    assert loser.headers['idempotent-replay'] == 'true'
    assert await count(db_session, Order) == 1 and await count(db_session, Payment) == 1
    assert await count(db_session, OrderItem) == 1 and await count(db_session, OrderStatusHistory) == 1


async def test_the_race_loser_with_a_different_body_gets_a_conflict(client, db_session, w, monkeypatch):
    key = new_key()
    await place(client, w.l1.id, public_body([(w.cola.id, 1)]), key=key)
    real = OrderService._find_by_key
    calls = []

    async def blind_at_first(self, location_id, idempotency_key):
        calls.append(1)
        return None if len(calls) == 1 else await real(self, location_id, idempotency_key)

    monkeypatch.setattr(OrderService, '_find_by_key', blind_at_first)
    r = await place(client, w.l1.id, public_body([(w.cola.id, 2)]), key=key)
    assert r.status_code == 409 and r.json()['error']['code'] == 'idempotency_key_reused'
    assert await count(db_session, Order) == 1


async def test_race_with_a_winner_that_vanished_asks_to_retry(client, db_session, w, monkeypatch):
    key = new_key()
    body = public_body([(w.cola.id, 1)])
    await place(client, w.l1.id, body, key=key)

    async def never_found(self, location_id, idempotency_key):
        return None

    monkeypatch.setattr(OrderService, '_find_by_key', never_found)
    r = await place(client, w.l1.id, body, key=key)
    assert r.status_code == 409 and r.json()['error']['code'] == 'idempotency_in_progress'
    assert await count(db_session, Order) == 1


async def test_another_integrity_error_is_not_hidden_as_a_repeat(client, db_session, w, monkeypatch):
    """Лише зіткнення саме з індексом ключа означає «дубль»; будь-яка інша помилка БД лишається помилкою."""
    async def broken_flush(self, *args, **kwargs):
        raise IntegrityError('INSERT', {}, Exception('violates foreign key constraint "fk_orders_customer_id"'))

    monkeypatch.setattr(AsyncSession, 'flush', broken_flush)
    r = await place(client, w.l1.id, public_body([(w.cola.id, 1)]))
    assert r.status_code == 500
    assert await count(db_session, Order) == 0


# ---------- заголовок Idempotency-Key ----------

async def test_the_key_header_is_required(client, db_session, w):
    r = await place(client, w.l1.id, public_body([(w.cola.id, 1)]), key=False)
    assert r.status_code == 422 and r.json()['error']['code'] == 'validation_error'
    assert await count(db_session, Order) == 0


@pytest.mark.parametrize('key', ['short', 'abcdefg', 'a' * 65, 'has space in it', 'semi;colon-key1', 'quote"quote1'])
async def test_malformed_keys_are_rejected(client, db_session, w, key):
    r = await place(client, w.l1.id, public_body([(w.cola.id, 1)]), key=key)
    assert r.status_code == 422 and r.json()['error']['code'] == 'validation_error'
    assert await count(db_session, Order) == 0


@pytest.mark.parametrize('key', ['abcdefgh', 'a' * 64, str(uuid.uuid4()), 'A_b-C_d-1234'])
async def test_reasonable_keys_are_accepted(client, w, key):
    assert (await place(client, w.l1.id, public_body([(w.cola.id, 1)]), key=key)).status_code == 201


def test_fingerprint_ignores_formatting_but_not_content():
    def fp(location_id=1, **overrides):
        body = {
            'customer': {'phone': '067 123 45 67', 'full_name': ' Марія '},
            'fulfillment_type': 'pickup',
            'items': [{'dish_id': 5, 'quantity': 2}],
            'payment_method': 'cash', 'customer_comment': ' привіт ', 'cutlery': False,
        }
        body.update(overrides)
        return request_fingerprint(location_id, PublicOrderCreate.model_validate(body))

    base = fp()
    assert len(base) == 64 and int(base, 16) >= 0
    assert fp(customer={'phone': '+380671234567', 'full_name': 'Марія'}, customer_comment='привіт') == base
    assert fp(1) == base and fp(2) != base
    assert fp(cutlery=True) != base
    assert fp(items=[{'dish_id': 5, 'quantity': 3}]) != base
    assert fp(items=[{'promotion_id': 5, 'quantity': 2}]) != base
    assert fp(payment_method='terminal') != base
    assert fp(customer_comment=None) != base


# ---------- замовлення з сайту очима персоналу ----------

async def test_staff_sees_the_website_order_with_comment_and_cutlery(client, w):
    number = (await place(
        client, w.l1.id, public_body([(w.cola.id, 1)], name='Марія', customer_comment='Дзвоніть у двері', cutlery=True),
    )).json()['order_number']
    listing = (await client.get('/api/v1/orders', headers=w.h.waiter)).json()
    row = next(o for o in listing if o['order_number'] == number)
    assert (row['source'], row['customer_comment'], row['cutlery']) == ('website', 'Дзвоніть у двері', True)

    card = (await client.get(f'/api/v1/orders/{row["id"]}', headers=w.h.waiter)).json()
    assert (card['source'], card['customer_comment'], card['cutlery']) == ('website', 'Дзвоніть у двері', True)
    assert card['staff_notes'] is None
    assert [(h['status'], h['changed_by']) for h in card['history']] == [('new', None)]
    assert card['payments'][0]['status'] == 'pending'


async def test_kitchen_screen_shows_the_guest_wishes(client, w):
    await place(client, w.l1.id, public_body([(w.cola.id, 1)], customer_comment='Без цибулі', cutlery=True))
    await place(client, w.l1.id, public_body([(w.cola.id, 1)]))
    r = await client.get('/api/v1/orders?active=true', headers=w.h.chef)
    assert r.status_code == 200
    rows = {(o['customer_comment'], o['cutlery']) for o in r.json()}
    assert rows == {('Без цибулі', True), (None, False)}


async def test_chef_sees_comment_in_the_card(client, w):
    number = (await place(client, w.l1.id, public_body([(w.cola.id, 1)], customer_comment='Без цибулі'))).json()['order_number']
    order_id = next(o['id'] for o in (await client.get('/api/v1/orders', headers=w.h.chef)).json() if o['order_number'] == number)
    card = (await client.get(f'/api/v1/orders/{order_id}', headers=w.h.chef)).json()
    assert card['customer_comment'] == 'Без цибулі'


async def test_waiter_can_take_a_website_order_through_the_whole_flow(client, w):
    number = (await place(client, w.l1.id, public_body([(w.cola.id, 2)]))).json()['order_number']
    order_id = next(o['id'] for o in (await client.get('/api/v1/orders', headers=w.h.waiter)).json() if o['order_number'] == number)
    for target in ('confirmed', 'preparing', 'ready'):
        r = await client.post(f'/api/v1/orders/{order_id}/status', json={'status': target}, headers=w.h.waiter)
        assert r.status_code == 200, r.text
    assert (await client.post(f'/api/v1/orders/{order_id}/payment/confirm', headers=w.h.waiter)).json()['payment_status'] == 'paid'
    done = await client.post(f'/api/v1/orders/{order_id}/status', json={'status': 'completed'}, headers=w.h.waiter)
    assert done.json()['status'] == 'completed'
    history = done.json()['history']
    assert history[0]['changed_by'] is None and history[-1]['changed_by']['full_name'] == 'Оля Офіціант'


async def test_website_order_of_one_location_is_hidden_from_the_other_locations_staff(client, w):
    number = (await place(client, w.l1.id, public_body([(w.cola.id, 1)]))).json()['order_number']
    order_id = next(o['id'] for o in (await client.get('/api/v1/orders', headers=w.h.waiter)).json() if o['order_number'] == number)
    assert (await client.get(f'/api/v1/orders/{order_id}', headers=w.h.waiter2)).status_code == 403
    assert (await client.get('/api/v1/orders', headers=w.h.waiter2)).json() == []


async def test_staff_order_accepts_comment_and_cutlery_too(client, w):
    body = pickup_payload(w.l1.id, [(w.cola.id, 1)], customer_comment='Гостя не турбувати', cutlery=True, staff_notes='VIP')
    card = (await client.post('/api/v1/orders', json=body, headers=w.h.waiter)).json()
    assert (card['customer_comment'], card['cutlery'], card['staff_notes']) == ('Гостя не турбувати', True, 'VIP')


async def test_staff_order_without_wishes_has_empty_fields(client, w):
    card = (await client.post('/api/v1/orders', json=pickup_payload(w.l1.id, [(w.cola.id, 1)]), headers=w.h.waiter)).json()
    assert card['customer_comment'] is None and card['cutlery'] is False


async def test_staff_endpoint_still_requires_a_login(client, w):
    r = await client.post('/api/v1/orders', json=pickup_payload(w.l1.id, [(w.cola.id, 1)]))
    assert r.status_code == 401


# ---------- обмеження самої БД ----------

async def _raw_order(db, location, **fields) -> Order:
    customer = Customer(phone=f'+38067{uuid.uuid4().int % 10_000_000:07d}')
    db.add(customer)
    await db.flush()
    order = Order(
        order_number=f'T-{uuid.uuid4().hex[:12]}', location_id=location.id, customer_id=customer.id,
        source=OrderSource.website, fulfillment_type=FulfillmentType.pickup,
        subtotal_price=10, total_price=10, **fields,
    )
    db.add(order)
    await db.flush()
    return order


async def test_database_keeps_an_idempotency_key_unique_per_location(db_session, w):
    await _raw_order(db_session, w.l1, idempotency_key='key-0000001', request_hash='h' * 64)
    await _raw_order(db_session, w.l2, idempotency_key='key-0000001', request_hash='h' * 64)     # інший заклад: можна
    with pytest.raises(IntegrityError, match='uq_orders_location_idempotency_key'):
        async with db_session.begin_nested():
            await _raw_order(db_session, w.l1, idempotency_key='key-0000001', request_hash='h' * 64)


async def test_orders_without_a_key_never_collide(db_session, w):
    for _ in range(3):
        await _raw_order(db_session, w.l1)
    assert await count(db_session, Order) == 3


@pytest.mark.parametrize('fields', [
    {'idempotency_key': 'key-0000001'}, {'request_hash': 'h' * 64},
])
async def test_database_wants_key_and_hash_together(db_session, w, fields):
    with pytest.raises(IntegrityError, match='ck_orders_idempotency_pair'):
        async with db_session.begin_nested():
            await _raw_order(db_session, w.l1, **fields)


async def test_database_limits_the_comment_length(db_session, w):
    await _raw_order(db_session, w.l1, customer_comment='а' * 1000)
    with pytest.raises(IntegrityError, match='ck_orders_customer_comment_length'):
        async with db_session.begin_nested():
            await _raw_order(db_session, w.l1, customer_comment='а' * 1001)


async def test_old_style_order_gets_default_cutlery(db_session, w):
    order = await _raw_order(db_session, w.l1)
    await db_session.refresh(order)
    assert order.cutlery is False and order.customer_comment is None
