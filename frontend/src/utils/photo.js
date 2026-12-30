// Ті самі обмеження, що й на бекенді
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const PHOTO_LIMIT = 5 * 1024 * 1024

export function photoError(file) {
  if (!file) return null
  if (!PHOTO_TYPES.includes(file.type)) return 'Потрібен JPG, PNG або WebP'
  return file.size > PHOTO_LIMIT ? 'Файл більший за 5 МБ' : null
}
