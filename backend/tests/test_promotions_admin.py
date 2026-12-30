"""/admin/promotions: створення, зміна і публікація акцій."""
import pytest

from app.db.enums import UserRole
from tests.factories import make_category, make_dish, make_location

URL = '/api/v1/admin/promotions'


@pytest.fixture
async def shop(db_session, login_as):
    login_as(UserRole.admin)
    location = await make_location(db_session)
    category = await make_category(db_session)
    pizza = await make_dish(db_session, category, 'Піца', '250.00', sell_in=[location])
    drink = await make_dish(db_session, category, 'Лимонад', '60.00', sell_in=[location])
    return location, pizza, drink


def body(location, *dishes, **extra):
    return {
        'title': 'Набір', 'location_ids': [location.id],
        'items': [{'dish_id': d.id, 'quantity': 1} for d in dishes], **extra,
    }


async def test_only_admin(client, login_as):
    assert (await client.get(URL)).status_code == 401
    for role in (UserRole.waiter, UserRole.chef):
        login_as(role)
        assert (await client.get(URL)).status_code == 403


async def test_create_is_draft_by_default_and_hidden_from_guests(client, shop):
    location, pizza, drink = shop
    r = await client.post(URL, json=body(location, pizza, drink, custom_price=280))
    assert r.status_code == 201, r.text
    promo = r.json()
    assert promo['status'] == 'draft'
    assert promo['custom_price'] == 280
    assert [i['dish_id'] for i in promo['items']] == [pizza.id, drink.id]
    assert (await client.get(f'/api/v1/locations/{location.id}/promotions')).json() == []


async def test_publish_shows_it_to_guests_with_auto_price(client, shop):
    location, pizza, drink = shop
    created = (await client.post(URL, json=body(location, pizza, drink))).json()
    r = await client.patch(f"{URL}/{created['id']}", json={'status': 'active'})
    assert r.status_code == 200, r.text
    [public] = (await client.get(f'/api/v1/locations/{location.id}/promotions')).json()
    assert public['price'] == 310


async def test_cannot_publish_without_items_or_locations(client, shop):
    location, pizza, _ = shop
    for payload in (body(location, status='active'), {**body(location, pizza), 'location_ids': [], 'status': 'active'}):
        r = await client.post(URL, json=payload)
        assert r.status_code == 422
        assert r.json()['error']['code'] == 'promotion_incomplete'
    created = (await client.post(URL, json=body(location, pizza, status='active'))).json()
    r = await client.patch(f"{URL}/{created['id']}", json={'items': []})
    assert r.status_code == 422
    assert len((await client.get(URL)).json()[0]['items']) == 1


async def test_update_replaces_items_and_switches_price_mode(client, shop):
    location, pizza, drink = shop
    created = (await client.post(URL, json=body(location, pizza, custom_price=200))).json()
    r = await client.patch(
        f"{URL}/{created['id']}", json={'custom_price': None, 'items': [{'dish_id': drink.id, 'quantity': 2}]},
    )
    assert r.status_code == 200, r.text
    assert r.json()['custom_price'] is None
    assert r.json()['items'] == [{'dish_id': drink.id, 'quantity': 2}]
    assert r.json()['title'] == 'Набір'


@pytest.mark.parametrize('extra, code', [
    ({'start_date': '2026-02-01', 'end_date': '2026-01-01'}, 'dates_order'),
    ({'items': [{'dish_id': 999999}]}, 'dish_not_found'),
    ({'location_ids': [999999]}, 'location_not_found'),
])
async def test_bad_data(client, shop, extra, code):
    location, pizza, _ = shop
    r = await client.post(URL, json={**body(location, pizza), **extra})
    assert r.status_code == 422, r.text
    assert r.json()['error']['code'] == code


async def test_unknown_promotion(client, shop):
    assert (await client.patch(f'{URL}/999999', json={'title': 'x'})).status_code == 404
