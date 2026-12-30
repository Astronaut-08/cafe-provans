"""/admin/ai-settings/{location_id}."""
from app.db.enums import UserRole
from tests.factories import make_location


def url(location_id: int) -> str:
    return f'/api/v1/admin/ai-settings/{location_id}'


async def test_only_admin(client, login_as):
    assert (await client.get(url(1))).status_code == 401
    login_as(UserRole.waiter)
    assert (await client.get(url(1))).status_code == 403


async def test_defaults_then_save_and_replace(client, db_session, login_as):
    login_as(UserRole.admin)
    location = await make_location(db_session)

    r = await client.get(url(location.id))
    assert r.status_code == 200, r.text
    assert r.json()['require_guest_confirmation'] is True
    assert r.json()['triggers'] == []

    r = await client.put(url(location.id), json={
        'tone_of_voice': 'Тепло', 'check_allergies': False, 'escalation_channel': '  ',
        'triggers': ['Алергії', 'Скарга', 'Алергії'],
    })
    assert r.status_code == 200, r.text
    assert r.json()['triggers'] == ['Алергії', 'Скарга']
    assert r.json()['escalation_channel'] is None

    r = await client.put(url(location.id), json={'triggers': ['Запит гостя']})
    assert r.json()['triggers'] == ['Запит гостя']
    assert r.json()['check_allergies'] is True
    assert (await client.get(url(location.id))).json() == r.json()


async def test_unknown_location(client, login_as):
    login_as(UserRole.admin)
    assert (await client.get(url(999999))).status_code == 404
