// Кошик у localStorage: щоб він переживав оновлення сторінки й закриття вкладки.
// Зберігаємо { locationId, items, savedAt }. Читання завжди обережне: localStorage може бути вимкнений
// (приватний режим), а дані в ньому можуть бути зіпсовані чи старі, тож сайт ніколи не має падати через це.

export const CART_KEY = 'provans.cart'
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000 // тиждень: ціни й меню за цей час могли змінитися
export const MAX_QUANTITY = 50 // стільки ж приймає бекенд

// У кошику бувають страви ('dish') і набори ('promo'), їхні id можуть збігатися
export const cartKey = (type, id) => `${type}:${id}`

// Рядок кошика з чужого джерела: перевіряємо форму й перебудовуємо обʼєкт лише з відомих полів.
// Повертає null, якщо рядок не можна довіряти.
function cleanItem(raw) {
  if (!raw || typeof raw !== 'object') return null
  const { type, id, name, price, quantity } = raw
  if (type !== 'dish' && type !== 'promo') return null
  if (!Number.isInteger(id) || id < 1) return null
  if (typeof name !== 'string' || !name) return null
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) return null
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) return null
  return { key: cartKey(type, id), type, id, name, price, quantity }
}

// Перетворює збережений текст на рядки кошика для закладу `locationId`.
// Порожній кошик: нічого не збережено, JSON зіпсований, кошик старіший за тиждень або зібраний в іншому закладі
// (ціни й наявність страв у кожному закладі свої).
export function parseCart(text, locationId, now = Date.now()) {
  try {
    const saved = JSON.parse(text)
    if (!saved || typeof saved !== 'object') return []
    if (saved.locationId !== locationId) return []
    if (!(now - saved.savedAt < MAX_AGE_MS)) return []
    if (!Array.isArray(saved.items)) return []

    // Однакові рядки зливаємо, а їх кількість обмежуємо, як у бекенді
    const byKey = new Map()
    for (const raw of saved.items) {
      const item = cleanItem(raw)
      if (!item || byKey.has(item.key)) continue
      byKey.set(item.key, item)
    }
    return [...byKey.values()]
  } catch {
    return []
  }
}

export function readCart(locationId) {
  try {
    return parseCart(localStorage.getItem(CART_KEY), locationId)
  } catch {
    return []
  }
}

// Порожній кошик не тримаємо: ключ видаляється
export function writeCart(locationId, items) {
  try {
    if (items.length) localStorage.setItem(CART_KEY, JSON.stringify({ locationId, items, savedAt: Date.now() }))
    else localStorage.removeItem(CART_KEY)
  } catch {
    // сховище недоступне чи переповнене: кошик працює в памʼяті, просто не переживе оновлення
  }
}
