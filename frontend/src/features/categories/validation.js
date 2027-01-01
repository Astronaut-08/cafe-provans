// Бекенд однакові назви не забороняє, але двох «Напоїв» у меню гість не розрізнить
export function categoryNameError(value, categories, ownId) {
  const name = value.trim().toLocaleLowerCase('uk')
  if (!name) return 'Вкажіть назву категорії'
  if (categories.some((c) => c.id !== ownId && c.name.toLocaleLowerCase('uk') === name)) {
    return 'Категорія з такою назвою вже є'
  }
  return null
}
