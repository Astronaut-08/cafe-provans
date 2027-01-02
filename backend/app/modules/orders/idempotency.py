"""Відбиток запиту для захисту від дубля замовлення з сайту.

Сайт із кожною спробою надсилає заголовок `Idempotency-Key` (випадковий рядок, який браузер вигадує
один раз на «одне замовлення»). Сервер зберігає його в замовленні разом із відбитком тіла запиту:

- той самий ключ і те саме тіло: це повтор (подвійне натискання, повтор після обриву звʼязку),
  нове замовлення не створюється, гість отримує номер і суму першого;
- той самий ключ, але ІНШЕ тіло: це помилка клієнта (ключ використали для іншого кошика), 409.

Відбиток рахуємо з УЖЕ перевіреного тіла (`model_dump`), а не з сирих байтів: телефон «067 123 45 67» і
«+380671234567», зайві пробіли чи інший порядок ключів у JSON дають однаковий відбиток.
"""
import hashlib
import json

from app.modules.orders.schemas import PublicOrderCreate


def request_fingerprint(location_id: int, data: PublicOrderCreate) -> str:
    """sha256 (hex, 64 символи) від заклад + нормалізоване тіло замовлення."""
    canonical = json.dumps(
        {'location_id': location_id, 'order': data.model_dump(mode='json')},
        sort_keys=True, ensure_ascii=False, separators=(',', ':'),
    )
    return hashlib.sha256(canonical.encode('utf-8')).hexdigest()
