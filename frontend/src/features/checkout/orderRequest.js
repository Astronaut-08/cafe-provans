import { cartKey } from '../cart/cartStorage'
import { parseAddress } from './validation'

// ---------- ключ від дубля ----------

// Випадковий ключ, який бекенд пам'ятає разом із замовленням (заголовок Idempotency-Key, 8-64 символи [A-Za-z0-9_-]).
export function newIdempotencyKey() {
  const crypto = globalThis.crypto
  // randomUUID є лише в захищеному контексті (HTTPS, localhost), а сайт може відкритися й по http
  if (crypto.randomUUID) return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

// «Спроба» замовлення тримає один ключ, поки тіло запиту не змінилося. Тому:
// - подвійне натискання чи повтор після обриву звʼязку (тіло те саме, ключ той самий) не створить друге замовлення;
// - гість змінив кошик чи адресу (тіло інше) і отримує новий ключ: це вже інше замовлення.
// Після прийнятого замовлення спробу скидають (reset), і наступне замовлення матиме свіжий ключ.
export function createAttempt() {
  let fingerprint = null
  let key = null
  return {
    keyFor(locationId, body) {
      const next = JSON.stringify([locationId, body])
      if (next !== fingerprint) {
        fingerprint = next
        key = newIdempotencyKey()
      }
      return key
    },
    reset() {
      fingerprint = null
      key = null
    },
  }
}

// ---------- тіло запиту ----------

// Із форми й кошика робимо тіло POST /locations/{id}/orders. Ціни не надсилаємо: їх рахує бекенд.
// `fulfillment` і `city` вже визначені сторінкою (самовивіз, якщо адреса поза зонами; обране місто чи «інше»).
export function buildOrderBody({ values, items, fulfillment, city }) {
  const body = {
    customer: { phone: values.phone.trim(), full_name: values.name.trim() },
    fulfillment_type: fulfillment,
    items: items.map((item) => ({
      [item.type === 'promo' ? 'promotion_id' : 'dish_id']: item.id,
      quantity: item.quantity,
    })),
    payment_method: values.payment,
    cutlery: values.cutlery,
  }

  const comment = values.comment.trim()
  if (comment) body.customer_comment = comment

  if (fulfillment === 'delivery') {
    const { street, building } = parseAddress(values.address)
    const details = [
      values.flat.trim() && `кв./оф. ${values.flat.trim()}`,
      values.entrance.trim() && `під’їзд/поверх: ${values.entrance.trim()}`,
    ].filter(Boolean).join('; ')
    body.delivery = { city, street, building, ...(details && { details }) }
  }
  return body
}

// ---------- помилки ----------

const UNAVAILABLE_REASONS = {
  not_found: 'вже немає в меню',
  not_in_menu: 'немає в цьому закладі',
  unavailable: 'зараз недоступно',
}

const NO_ANSWER =
  'Не вдалося звʼязатися із сервером. Замовлення могло не дійти: натисніть кнопку ще раз, дубля не буде.'

// Відповідь бекенду на невдале замовлення у вигляді, готовому для показу:
// { code, message, unavailable: [{ key, name, reason }] }. `unavailable` заповнений для invalid_items:
// це рядки кошика, яких уже не можна замовити.
export function describeOrderError(error) {
  const api = error?.data?.error
  // Немає відповіді у форматі API: обрив звʼязку, таймаут, 502 від nginx
  if (!api || typeof api.code !== 'string') return { code: 'no_answer', message: NO_ANSWER, unavailable: [] }

  const unavailable =
    api.code === 'invalid_items' && Array.isArray(api.details)
      ? api.details.map((d) => ({
          key: d.dish_id != null ? cartKey('dish', d.dish_id) : cartKey('promo', d.promotion_id),
          name: d.name,
          reason: UNAVAILABLE_REASONS[d.reason] ?? UNAVAILABLE_REASONS.unavailable,
        }))
      : []

  return { code: api.code, message: api.message, unavailable }
}
