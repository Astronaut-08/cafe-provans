import { useState } from 'react'
import Icon from '../components/Shared/Icon/Icon'
import MenuEmptyState from '../components/Support/MenuEmptyState/MenuEmptyState'
import VenueHours from '../components/Support/VenueHours/VenueHours'
import MenuCard from '../components/Website/MenuCard/MenuCard'
import MenuIntro from '../components/Website/MenuIntro/MenuIntro'
import { useDishes } from '../features/menu/useDishes'
import { plural } from '../utils/format'
import styles from './MenuPage.module.css'

export default function MenuPage() {
  const { categories, dishes, isLoading, isError, refetch } = useDishes()
  const [categoryId, setCategoryId] = useState(null) // null означає "Усе меню"
  const [search, setSearch] = useState('')

  // Обраної категорії може не бути в іншому місті: тоді показуємо все
  const category = categories.find((c) => c.id === categoryId)
  const query = search.trim().toLocaleLowerCase('uk')
  const shown = (category?.dishes ?? dishes).filter((d) =>
    `${d.name} ${d.description ?? ''}`.toLocaleLowerCase('uk').includes(query),
  )
  const tabs = [{ id: null, name: 'Усе меню' }, ...categories]

  return (
    <div className="container">
      <VenueHours />

      <MenuIntro
        crumb="Меню"
        title="Меню для вашого настрою"
        mobileTitle="Що вам до смаку?"
        subtitle="Від піци з печі до чогось солодкого. Обирайте своє."
        mobileSubtitle="Піца з печі, улюблений wok чи десерт. Обирайте — ми приготуємо."
      >
        <label className={styles.search}>
          <Icon name="search" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Знайти страву чи інгредієнт"
            aria-label="Пошук у меню"
          />
        </label>
      </MenuIntro>

      <div className={styles.info}>
        <p><Icon name="shopping-bag" /> Замовляйте на самовивіз або доставку</p>
        <p>Адресу, вартість і час уточнимо під час оформлення</p>
      </div>

      {isLoading ? (
        <p className={styles.status}>Завантажуємо меню…</p>
      ) : isError || dishes.length === 0 ? (
        <div className={styles.status}><MenuEmptyState onRetry={refetch} /></div>
      ) : (
        <div className={styles.layout}>
          <aside>
            <p className={`eyebrow ${styles.label}`}>Категорії</p>
            <div className={styles.tabs}>
              {tabs.map((tab) => {
                const isActive = tab.id === (category?.id ?? null)
                return (
                  <button
                    key={tab.id ?? 'all'}
                    type="button"
                    className={`${styles.tab} ${isActive ? styles.active : ''}`}
                    aria-pressed={isActive}
                    onClick={() => setCategoryId(tab.id)}
                  >
                    {tab.name}
                    {tab.id === null && <span>{dishes.length}</span>}
                  </button>
                )
              })}
            </div>
          </aside>

          <section>
            <div className={styles.head}>
              <h2>{category?.name ?? 'З печі та з кухні'}</h2>
              <p>{plural(shown.length, ['страва', 'страви', 'страв'])}<span> · обирайте без поспіху</span></p>
            </div>

            {shown.length > 0 ? (
              <div className={styles.grid}>
                {shown.map((dish) => <MenuCard key={dish.id} dish={dish} />)}
              </div>
            ) : (
              <p className={styles.status}>Нічого не знайшлося. Спробуйте інший запит або категорію.</p>
            )}

            <p className={styles.allergy}>
              <Icon name="info" size={16} />
              Маєте алергії? Повідомте нам перед замовленням — уточнимо склад на кухні.
            </p>
          </section>
        </div>
      )}
    </div>
  )
}
