// Підтвердження прийнятого замовлення (номер і сума) лежить у sessionStorage: гість не втратить номер,
// якщо оновить сторінку. Кошик до того часу вже порожній, тож без цього сторінка показала б «кошик порожній».
const KEY = 'provans.placed'
const MAX_AGE_MS = 60 * 60 * 1000 // через годину підтвердження вже не актуальне, його не показуємо

export function writePlaced(placed) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...placed, savedAt: Date.now() }))
  } catch {
    // сховище недоступне: підтвердження лишається лише на екрані
  }
}

export function clearPlaced() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // нічого страшного
  }
}

// Збережене підтвердження або null (немає, зіпсоване чи неповне)
export function readPlaced() {
  try {
    const placed = JSON.parse(sessionStorage.getItem(KEY))
    const ok =
      placed &&
      typeof placed.orderNumber === 'string' &&
      typeof placed.total === 'number' &&
      Date.now() - placed.savedAt < MAX_AGE_MS &&
      (placed.fulfillment === 'pickup' || placed.fulfillment === 'delivery')
    return ok ? placed : null
  } catch {
    return null
  }
}
