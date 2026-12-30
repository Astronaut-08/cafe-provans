// "вул. Шевченка, 12а" -> { street: "вул. Шевченка", building: "12а" }; null, якщо немає номера будинку.
// Бекенд приймає вулицю й будинок окремими полями, а на макеті поле одне.
export function parseAddress(text) {
  const match = text
    .trim()
    .match(/^(.+?)[\s,]+(?:буд\.?\s*)?(\d+\s?[а-яіїєґa-z]?(?:[/-]\d+[а-яіїєґa-z]?)?)$/iu)
  return match ? { street: match[1].trim(), building: match[2] } : null
}

// Так само перевіряє бекенд: міжнародний номер із "+" або український без нього
export const isPhone = (value) => /^(\+\d{10,15}|380\d{9}|0\d{9})$/.test(value.replace(/[\s()./-]/g, ''))

// stage: 'address' (лише перевірка зони) або 'order' (уся форма)
export function validateCheckout(values, { stage, delivery, city }) {
  const errors = {}

  if (delivery) {
    if (!city) errors.cityOther = 'Вкажіть місто або село'
    if (!parseAddress(values.address)) errors.address = 'Вкажіть вулицю та номер будинку'
  }
  if (stage === 'address') return errors

  if (!values.name.trim()) errors.name = 'Вкажіть ім’я'
  if (!isPhone(values.phone)) errors.phone = 'Вкажіть номер телефону, наприклад +380 67 123 45 67'
  if (!values.consent) errors.consent = 'Без згоди на обробку даних замовлення не оформити'
  return errors
}
