import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AdminMenuRow, { MenuTableHead } from '../../components/Admin/AdminMenuRow/AdminMenuRow'
import AdminSearch from '../../components/Admin/AdminSearch/AdminSearch'
import DishEditor from '../../components/Admin/DishEditor/DishEditor'
import Icon from '../../components/Shared/Icon/Icon'
import {
  useGetAdminLocationsQuery,
  useGetAllergensQuery,
  useGetCategoriesQuery,
  useGetDishesQuery,
} from '../../features/dishes/dishesApi'
import { plural } from '../../utils/format'
import shared from './admin.module.css'
import styles from './MenuEditor.module.css'

export default function MenuEditor({ venueId }) {
  const [params, setParams] = useSearchParams()
  const selected = params.get('dish') // id, "new" або null
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState(null)
  const [chosenCity, setChosenCity] = useState(null)
  const [warning, setWarning] = useState(null)
  const panel = useRef(null)

  const dishesQuery = useGetDishesQuery()
  const { data: categories } = useGetCategoriesQuery()
  const { data: allergens } = useGetAllergensQuery()
  const { data: locations } = useGetAdminLocationsQuery()
  const dishes = dishesQuery.data
  const ready = dishes && categories && allergens && locations

  // Заклад, обраний зліва, важливіший за фільтр на сторінці
  const cityId = venueId ?? chosenCity
  const linkIn = (dish, id) => dish.locations.find((l) => l.location_id === id)
  const term = search.trim().toLocaleLowerCase('uk')
  const matching = (dishes ?? []).filter(
    (d) =>
      (!cityId || linkIn(d, cityId)) &&
      (!term || `${d.name} ${d.description ?? ''}`.toLocaleLowerCase('uk').includes(term)),
  )
  const shown = categoryId ? matching.filter((d) => d.category_id === categoryId) : matching

  const open = (id) => {
    setParams(id ? { dish: id } : {}, { replace: true, preventScrollReset: true })
  }

  // Першу страву відкриваємо один раз: фільтри потім не підміняють форму
  const firstId = ready ? shown[0]?.id : undefined
  useEffect(() => {
    if (!selected && firstId) setParams({ dish: firstId }, { replace: true, preventScrollReset: true })
  }, [selected, firstId, setParams])

  const scrollToEditor = () => {
    setWarning(null)
    if (window.matchMedia('(max-width: 1200px)').matches) {
      setTimeout(() => panel.current?.scrollIntoView({ behavior: 'smooth' }), 50)
    }
  }

  const dish = dishes?.find((d) => String(d.id) === selected)

  return (
    <>
      <div className={shared.head}>
        <div>
          <h1>Меню</h1>
          <p>{dishes ? `${plural(dishes.length, ['страва', 'страви', 'страв'])} · ` : ''}доступність і міста публікації</p>
        </div>
        <div className={shared.actions}>
          <Link to="categories" className={`btn btn-outline ${shared.button}`}>Категорії</Link>
          <Link to="?dish=new" preventScrollReset onClick={scrollToEditor} className={`btn btn-primary ${shared.button}`}>
            <Icon name="plus" size={16} /> Додати страву
          </Link>
        </div>
      </div>

      <div className={styles.layout}>
        <section className={styles.list}>
          <AdminSearch label="Пошук за назвою або інгредієнтом" value={search} onChange={(e) => setSearch(e.target.value)} />

          <div className={shared.chips}>
            <button type="button" className={shared.chip} aria-pressed={!categoryId} onClick={() => setCategoryId(null)}>
              Усі · {matching.length}
            </button>
            {categories?.map((c) => (
              <button key={c.id} type="button" className={shared.chip} aria-pressed={categoryId === c.id} onClick={() => setCategoryId(c.id)}>
                {c.name} · {matching.filter((d) => d.category_id === c.id).length}
              </button>
            ))}
          </div>

          <label className={styles.cityBar}>
            Міста:
            <select value={cityId ?? ''} disabled={Boolean(venueId)} onChange={(e) => setChosenCity(Number(e.target.value) || null)}>
              <option value="">усі</option>
              {locations?.map((l) => <option key={l.id} value={l.id}>{l.city}</option>)}
            </select>
          </label>

          <h2 className={styles.subtitle}>Страви на сайті</h2>

          {dishesQuery.isError && (
            <p className={shared.status}>
              Не вдалося завантажити страви. <button type="button" onClick={dishesQuery.refetch}>Повторити</button>
            </p>
          )}
          {!ready && !dishesQuery.isError && <p className={shared.status}>Завантаження…</p>}
          {ready && (
            <div className={styles.table}>
              <MenuTableHead />
              <ul>
                {shown.map((d) => {
                  const link = cityId ? linkIn(d, cityId) : null
                  return (
                    <AdminMenuRow
                      key={d.id}
                      dish={d}
                      category={categories.find((c) => c.id === d.category_id)?.name}
                      cities={locations.filter((l) => linkIn(d, l.id)?.is_available).map((l) => l.city)}
                      price={link?.price_override ?? d.price}
                      isAvailable={d.is_available && (link ? link.is_available : d.locations.some((l) => l.is_available))}
                      to={`?dish=${d.id}`}
                      isSelected={String(d.id) === selected}
                      onClick={scrollToEditor}
                    />
                  )
                })}
              </ul>
              {shown.length === 0 && <p className={styles.empty}>Страв за цими умовами немає.</p>}
            </div>
          )}

          <p className={shared.info}>
            <Icon name="info" size={16} />
            Меню на сайті враховує обране місто. Знята з продажу страва лишається в меню з позначкою «Немає».
          </p>
        </section>

        <div ref={panel} className={styles.panel}>
          {warning && <p className={styles.warning} role="alert">{warning}</p>}
          {ready && (selected === 'new' || dish) && (
            <DishEditor
              key={selected}
              dish={dish ?? null}
              categories={categories}
              locations={locations}
              allergens={allergens}
              onCreated={(id, message) => {
                setWarning(message)
                setSearch('')
                setCategoryId(null)
                open(id)
              }}
              onClose={() => open(null)}
            />
          )}
        </div>
      </div>
    </>
  )
}
