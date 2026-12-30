// Обчислення для картки й редактора: бекенд віддає лише id страв і кількість
export function describeOffer(offer, dishes, cityId) {
  const items = offer.items.map((i) => ({ ...i, dish: dishes.find((d) => d.id === i.dish_id) })).filter((i) => i.dish)
  const priceOf = (dish) => dish.locations.find((l) => l.location_id === cityId)?.price_override ?? dish.price
  const total = items.reduce((sum, i) => sum + priceOf(i.dish) * i.quantity, 0)
  const venues = cityId ? [cityId] : offer.location_ids

  // Страви, яких зараз немає: зняті з продажу або відсутні в якомусь із закладів акції
  const missing = items
    .filter(
      ({ dish }) =>
        !dish.is_available || venues.some((id) => !dish.locations.find((l) => l.location_id === id)?.is_available),
    )
    .map((i) => i.dish.name)

  const weight = items.every((i) => i.dish.weight) ? items.reduce((s, i) => s + i.dish.weight * i.quantity, 0) : 0
  const diameters = [...new Set(items.map((i) => i.dish.diameter).filter(Boolean))]

  let state = offer.status === 'active' ? 'published' : offer.status
  if (state === 'published' && offer.pause_if_unavailable && missing.length > 0) state = 'paused'

  return {
    items,
    total,
    price: offer.custom_price ?? total,
    missing,
    state,
    composition: items.map((i) => (i.quantity > 1 ? `${i.quantity} × ${i.dish.name}` : i.dish.name)).join(' + '),
    meta: [diameters.length > 0 && `${diameters.join(' і ')} см`, weight > 0 && `${weight} г`].filter(Boolean).join(' · '),
    image: items.find((i) => i.dish.image_url)?.dish.image_url,
  }
}

export const OFFER_STATE = {
  published: { label: 'Опубліковано', tone: 'success', tab: 'Опубліковані' },
  paused: { label: 'На паузі', tone: 'warning', tab: 'На паузі' },
  draft: { label: 'Чернетка', tone: 'neutral', tab: 'Чернетки' },
  archived: { label: 'В архіві', tone: 'neutral', tab: 'Архів' },
}

const shortDate = (value) => value.split('-').reverse().slice(0, 2).join('.')

export function scheduleText({ start_date, end_date, start_time, end_time }) {
  const dates =
    start_date && end_date
      ? `${shortDate(start_date)}–${shortDate(end_date)}`
      : start_date
        ? `З ${shortDate(start_date)}`
        : end_date
          ? `До ${shortDate(end_date)}`
          : 'Щодня'
  const from = start_time?.slice(0, 5)
  const to = end_time?.slice(0, 5)
  const hours = from && to ? `${from}–${to}` : from ? `з ${from}` : to ? `до ${to}` : 'увесь день'
  return `${dates} · ${hours}`
}
