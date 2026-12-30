// Ті самі вимоги, що й NewPassword на бекенді
export function newPasswordError(value) {
  if (!value) return 'Введіть новий пароль'
  if (value.length < 8) return 'Новий пароль має містити щонайменше 8 символів.'
  if (value.length > 128) return 'Новий пароль має містити не більше 128 символів.'
  if (!value.trim()) return 'Пароль не може складатися лише з пробілів.'
  return undefined
}
