import { Link } from 'react-router-dom'
import Icon from '../components/Shared/Icon/Icon'
import VenueHours from '../components/Support/VenueHours/VenueHours'
import MenuIntro from '../components/Website/MenuIntro/MenuIntro'
import OfferCard from '../components/Website/OfferCard/OfferCard'
import { useSelectedLocation } from '../features/location/useSelectedLocation'
import { useDishes } from '../features/menu/useDishes'
import { useGetPromotionsQuery } from '../features/promotions/promotionsApi'
import styles from './OffersPage.module.css'

export default function OffersPage() {
  const { location, isError: locationError } = useSelectedLocation()
  const { dishes } = useDishes()
  const { currentData: promotions, isError } = useGetPromotionsQuery(location?.id, { skip: !location })

  // Акція не має власного фото й ваги, тому беремо їх зі страв, що входять до неї
  const byId = new Map(dishes.map((d) => [d.id, d]))
  const details = (promo) => ({
    image: promo.items.map((i) => byId.get(i.dish_id)?.image_url).find(Boolean),
    weight: promo.items.every((i) => byId.get(i.dish_id)?.weight)
      ? promo.items.reduce((sum, i) => sum + byId.get(i.dish_id).weight * i.quantity, 0)
      : null,
  })
  const [first, ...rest] = promotions ?? []

  return (
    <div className="container">
      <VenueHours />

      <MenuIntro crumb="Пропозиції" title="Більше смаку разом" subtitle="Невеликі приводи зібратися за одним столом.">
        <Link to="/menu" className={styles.back}>Повернутися до меню ↗</Link>
      </MenuIntro>

      {isError || locationError ? (
        <p className={styles.status}>Не вдалося завантажити пропозиції. Оновіть сторінку.</p>
      ) : !promotions ? (
        <p className={styles.status}>Завантажуємо пропозиції…</p>
      ) : !first ? (
        <p className={styles.status}>Зараз активних пропозицій немає. Загляньте пізніше.</p>
      ) : (
        <div className={styles.list}>
          <div className={styles.wide}>
            <OfferCard promo={first} {...details(first)} featured />
          </div>
          {rest.map((promo) => <OfferCard key={promo.id} promo={promo} {...details(promo)} />)}
        </div>
      )}

      <aside className={styles.note}>
        <Icon name="info" size={20} />
        <div>
          <p className={styles.noteTitle}>Перед замовленням</p>
          <p>
            Набори додаються до кошика цілком. Наявність страв та можливі зміни складу уточнить
            заклад. Вартість доставки, якщо вона потрібна, розраховується окремо.
          </p>
        </div>
      </aside>
    </div>
  )
}
