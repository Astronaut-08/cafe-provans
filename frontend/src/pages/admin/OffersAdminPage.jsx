import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import AdminOfferCard from '../../components/Admin/AdminOfferCard/AdminOfferCard'
import AdminSearch from '../../components/Admin/AdminSearch/AdminSearch'
import OfferEditor from '../../components/Admin/OfferEditor/OfferEditor'
import Icon from '../../components/Shared/Icon/Icon'
import { useGetAdminLocationsQuery, useGetCategoriesQuery, useGetDishesQuery } from '../../features/dishes/dishesApi'
import { describeOffer, OFFER_STATE } from '../../features/offers/describe'
import { useGetAdminPromotionsQuery } from '../../features/offers/offersApi'
import { plural } from '../../utils/format'
import shared from './admin.module.css'
import styles from './MenuEditor.module.css'

export default function OffersAdminPage() {
  const { venueId } = useOutletContext()
  const [params, setParams] = useSearchParams()
  const selected = params.get('offer') // id, "new" або null
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('all')
  const [chosenCity, setChosenCity] = useState(null)
  const panel = useRef(null)

  const offersQuery = useGetAdminPromotionsQuery()
  const { data: dishes } = useGetDishesQuery()
  const { data: categories } = useGetCategoriesQuery()
  const { data: locations } = useGetAdminLocationsQuery()
  const offers = offersQuery.data
  const ready = offers && dishes && categories && locations

  const cityId = venueId ?? chosenCity
  const term = search.trim().toLocaleLowerCase('uk')
  const matching = ready
    ? offers
        .filter((o) => (!cityId || o.location_ids.includes(cityId)) && o.title.toLocaleLowerCase('uk').includes(term))
        .map((offer) => ({ offer, details: describeOffer(offer, dishes, cityId) }))
    : []
  const current = matching.filter((m) => m.details.state !== 'archived')
  const inState = (state) => matching.filter((m) => m.details.state === state)
  const shown = tab === 'all' ? current : inState(tab)
  const tabs = Object.keys(OFFER_STATE).filter((s) => s === 'published' || s === 'paused' || inState(s).length > 0 || s === tab)

  const firstId = shown[0]?.offer.id
  useEffect(() => {
    if (!selected && firstId) setParams({ offer: firstId }, { replace: true, preventScrollReset: true })
  }, [selected, firstId, setParams])

  const scrollToEditor = () => {
    if (window.matchMedia('(max-width: 1200px)').matches) {
      setTimeout(() => panel.current?.scrollIntoView({ behavior: 'smooth' }), 50)
    }
  }
  const open = (id) => setParams(id ? { offer: id } : {}, { replace: true, preventScrollReset: true })
  const offer = offers?.find((o) => String(o.id) === selected)

  return (
    <>
      <div className={shared.head}>
        <div>
          <h1>Спеціальні пропозиції</h1>
          <p>
            Набори, умови й розклад показу на сайті
            {offers && ` · ${plural(offers.filter((o) => o.status !== 'archived').length, ['пропозиція', 'пропозиції', 'пропозицій'])}`}
          </p>
        </div>
        <Link to="?offer=new" preventScrollReset onClick={scrollToEditor} className={`btn btn-primary ${shared.button}`}>
          <Icon name="plus" size={16} /> Створити пропозицію
        </Link>
      </div>

      {offersQuery.isError ? (
        <p className={shared.status}>
          {offersQuery.error.status === 404
            ? 'На сервері ще немає API акцій. Оновіть і перезапустіть бекенд.'
            : 'Не вдалося завантажити пропозиції.'}{' '}
          <button type="button" onClick={offersQuery.refetch}>Повторити</button>
        </p>
      ) : (
        <div className={styles.layout}>
          <section className={styles.list}>
            <AdminSearch label="Знайти пропозицію" value={search} onChange={(e) => setSearch(e.target.value)} />
            <div className={shared.chips}>
              <button type="button" className={shared.chip} aria-pressed={tab === 'all'} onClick={() => setTab('all')}>
                Усі · {current.length}
              </button>
              {tabs.map((state) => (
                <button key={state} type="button" className={shared.chip} aria-pressed={tab === state} onClick={() => setTab(state)}>
                  {OFFER_STATE[state].tab} · {inState(state).length}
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

            {!ready && <p className={shared.status}>Завантаження…</p>}
            {ready && shown.length === 0 && <p className={shared.status}>Пропозицій за цими умовами немає.</p>}
            <ul className={styles.cards}>
              {shown.map(({ offer: item, details }) => (
                <AdminOfferCard
                  key={item.id}
                  offer={item}
                  details={details}
                  cities={locations.filter((l) => item.location_ids.includes(l.id)).map((l) => l.city ?? l.name)}
                  to={`?offer=${item.id}`}
                  isSelected={String(item.id) === selected}
                  onClick={scrollToEditor}
                />
              ))}
            </ul>
            <p className={shared.info}>
              <Icon name="info" size={16} />
              Набори додаються до кошика цілком. Доставка розраховується окремо; зміни складу уточнює заклад.
            </p>
          </section>

          <div ref={panel} className={styles.panel}>
            {ready && (selected === 'new' || offer) && (
              <OfferEditor
                key={selected}
                offer={offer ?? null}
                dishes={dishes}
                categories={categories}
                locations={locations}
                onCreated={(id) => {
                  setSearch('')
                  setTab('all')
                  open(id)
                }}
                onClose={() => open(null)}
              />
            )}
          </div>
        </div>
      )}
    </>
  )
}
