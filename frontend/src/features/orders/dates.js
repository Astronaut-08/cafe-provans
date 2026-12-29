const pad = (n) => String(n).padStart(2, '0')

// Дата для <input type="date"> за місцевим часом
export const toDateInput = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

// Межі доби "YYYY-MM-DD" у форматі, який чекає бекенд (з часовим поясом)
export function dayRange(value) {
  const [year, month, day] = value.split('-').map(Number)
  return {
    from: new Date(year, month - 1, day).toISOString(),
    to: new Date(year, month - 1, day + 1).toISOString(),
  }
}

export const formatTime = (iso) => new Date(iso).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })
export const formatDate = (iso) => new Date(iso).toLocaleDateString('uk-UA')
export const formatDayTitle = (date) => date.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' })
