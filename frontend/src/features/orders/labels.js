export const ORDER_STATUS = {
  new: { label: 'Нове', tone: 'warning', tab: 'Нові', action: null },
  confirmed: { label: 'Підтверджено', tone: 'warning', tab: 'Підтверджені', action: 'Підтвердити' },
  preparing: { label: 'У роботі', tone: 'progress', tab: 'Готуються', action: 'Взяти в роботу' },
  ready: { label: 'Готово', tone: 'success', tab: 'Готові', action: 'Позначити готовим' },
  out_for_delivery: { label: 'У дорозі', tone: 'progress', tab: 'У дорозі', action: 'Передати кур’єру' },
  completed: { label: 'Завершено', tone: 'neutral', tab: 'Завершені', action: 'Завершити' },
  cancelled: { label: 'Скасовано', tone: 'neutral', tab: 'Скасовані', action: 'Скасувати' },
}

export const PAYMENT_STATUS = {
  unpaid: 'Не оплачено',
  pending: 'Не оплачено',
  paid: 'Оплачено',
  failed: 'Не відбулась',
  refunded: 'Повернено',
}

export const PAYMENT_PROVIDER = { cash: 'готівка', terminal: 'термінал' }
export const FULFILLMENT = { pickup: 'Самовивіз', delivery: 'Доставка' }
export const ORDER_SOURCE = { waiter: 'Оформлено офіціантом', website: 'Замовлення з сайту', ai_chat: 'З AI-чату' }
