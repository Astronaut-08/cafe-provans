export const formatPrice = (value) =>
  `${value.toLocaleString('uk-UA', { maximumFractionDigits: 2 })} ₴`

// "10:00:00" -> "10:00–22:00"; null, якщо години не заповнені
export const formatHours = (location) =>
  location?.opening_time && location?.closing_time
    ? `${location.opening_time.slice(0, 5)}–${location.closing_time.slice(0, 5)}`
    : null

// plural(2, ['страва', 'страви', 'страв']) -> "2 страви"
const rules = new Intl.PluralRules('uk')
export const plural = (count, [one, few, many]) =>
  `${count} ${{ one, few }[rules.select(count)] ?? many}`

export const telHref = (phone) => `tel:${phone.replace(/[^\d+]/g, '')}`

// У базі може бути і повне посилання, і просто нік
export function parseInstagram(value) {
  if (!value) return null
  const isUrl = /^https?:\/\//i.test(value)
  const name = (isUrl ? value.replace(/[/?]+$/, '').split('/').pop() : value).replace(/^@/, '')
  return { url: isUrl ? value : `https://instagram.com/${name}`, handle: `@${name}` }
}

// Місцевий відмінок не вивести з назви міста, тому перелік вручну
const locative = { 'Болехів': 'в Болехові', 'Велика Тур’я': 'у Великій Тур’ї', "Велика Тур'я": "у Великій Тур'ї" }
export const inCity = (city) => locative[city]

const genitive = { 'Болехів': 'Болехова', 'Велика Тур’я': 'Великої Тур’ї', "Велика Тур'я": "Великої Тур'ї" }
export const ofCity = (city) => genitive[city]
