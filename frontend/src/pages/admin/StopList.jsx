import { useState } from 'react'
import AdminSearch from '../../components/Admin/AdminSearch/AdminSearch'
import Switch from '../../components/Shared/Switch/Switch'
import { useSetAvailabilityMutation } from '../../features/dishes/dishesApi'
import { useGetMenuQuery } from '../../features/menu/menuApi'
import { formatPrice } from '../../utils/format'
import shared from './admin.module.css'
import styles from './StopList.module.css'

function StopRow({ dish, locationId }) {
  const [setAvailability, { isLoading, error, data }] = useSetAvailabilityMutation()
  // У закладі увімкнули, а в меню страви все одно немає: її зняв з продажу адмін
  const blockedByAdmin = data?.is_available && !dish.is_available && !isLoading

  return (
    <li>
      <Switch
        label={dish.name}
        hint={`${formatPrice(dish.price)} · ${dish.is_available ? 'є в наявності' : 'немає'}`}
        checked={dish.is_available}
        disabled={isLoading}
        onChange={(e) => setAvailability({ locationId, dishId: dish.id, isAvailable: e.target.checked })}
      />
      {error && <p role="alert">{error.data?.error?.message ?? 'Не вдалося зберегти'}</p>}
      {blockedByAdmin && <p role="alert">Страву знято з продажу в усіх закладах. Увімкнути її може адміністратор.</p>}
    </li>
  )
}

export default function StopList({ venueId }) {
  const { currentData: menu, isError } = useGetMenuQuery(venueId, {
    skip: !venueId,
    pollingInterval: 30000,
    skipPollingIfUnfocused: true,
  })
  const [search, setSearch] = useState('')
  const term = search.trim().toLocaleLowerCase('uk')

  const categories = (menu?.categories ?? [])
    .map((c) => ({ ...c, dishes: c.dishes.filter((d) => d.name.toLocaleLowerCase('uk').includes(term)) }))
    .filter((c) => c.dishes.length > 0)

  return (
    <div className={styles.page}>
      <div className={shared.head}>
        <div>
          <h1>Наявність страв</h1>
          <p>Позначайте, що закінчилось у вашому закладі. Ціни та самі страви змінює адміністратор.</p>
        </div>
      </div>

      <AdminSearch label="Пошук за назвою" value={search} onChange={(e) => setSearch(e.target.value)} />

      {!venueId && <p className={shared.status}>Вашому обліковому запису не призначено заклад.</p>}
      {isError && <p className={shared.status}>Не вдалося завантажити меню.</p>}
      {venueId && !menu && !isError && <p className={shared.status}>Завантаження…</p>}
      {menu && categories.length === 0 && <p className={shared.status}>Нічого не знайдено.</p>}

      {categories.map((category) => (
        <section key={category.id}>
          <h2>{category.name}</h2>
          <ul>
            {category.dishes.map((dish) => <StopRow key={dish.id} dish={dish} locationId={venueId} />)}
          </ul>
        </section>
      ))}
    </div>
  )
}
