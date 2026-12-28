import { Link } from 'react-router-dom'
import heroImage from '../assets/home/hero.jpg'
import venueImage from '../assets/home/venue.jpg'
import Icon from '../components/Shared/Icon/Icon'
import VenueHours from '../components/Support/VenueHours/VenueHours'
import MenuCard from '../components/Website/MenuCard/MenuCard'
import { useSelectedLocation } from '../features/location/useSelectedLocation'
import { useDishes } from '../features/menu/useDishes'
import { useGetPromotionsQuery } from '../features/promotions/promotionsApi'
import { formatHours, formatPrice, parseInstagram, telHref } from '../utils/format'
import styles from './HomePage.module.css'

// Місцевий відмінок не вивести з назви міста, тому перелік вручну
const inCity = { 'Болехів': 'в Болехові', 'Велика Тур’я': 'у Великій Тур’ї', "Велика Тур'я": "у Великій Тур'ї" }

export default function HomePage() {
  const { location } = useSelectedLocation()
  const { dishes } = useDishes()
  const { currentData: promotions = [] } = useGetPromotionsQuery(location?.id, { skip: !location })

  // Страви з позначкою "на головну"; якщо таких немає, перші з меню
  const featured = dishes.filter((d) => d.show_on_home)
  const shown = (featured.length ? featured : dishes).slice(0, 3)
  const promo = promotions.find((p) => p.show_on_home) ?? promotions[0]

  const hours = formatHours(location)
  const instagram = parseInstagram(location?.instagram)
  const city = location?.city

  return (
    <div className="container">
      <VenueHours />

      <section className={styles.hero}>
        <div className={styles.heroText}>
          <p className={`eyebrow ${styles.place}`}>
            Ваше місце {city && (inCity[city] ?? `· ${city}`)}
          </p>
          <h1 className={styles.heroTitle}>Теплі зустрічі.<br />Піца з вогню.</h1>
          <p className={styles.lead}>
            Хрустка скоринка, улюблені страви й час для своїх. Завітайте до Provans або замовляйте
            там, де вам затишно.
          </p>
          <div className={styles.actions}>
            <Link to="/menu" className="btn btn-primary">Обрати з меню <Icon name="arrow-right" /></Link>
            <Link to="/offers" className="btn btn-outline">Наші пропозиції</Link>
          </div>
          {hours && (
            <p className={styles.hours}>
              <Icon name="clock" size={16} /> Щодня {hours}{city && ` · ${city}`}
            </p>
          )}
        </div>

        <div className={styles.heroMedia}>
          <img src={heroImage} alt="Піца з дров’яної печі" />
          <div className={styles.note}>
            <Icon name="flame" size={22} />
            <p><strong>Піца на дровах</strong><span>Вогонь. Тісто. Трохи любові.</span></p>
          </div>
        </div>
      </section>

      <ul className={styles.features}>
        <li><Icon name="flame" /> Піца на дровах</li>
        <li><Icon name="shopping-bag" /> Із собою або доставка</li>
        <li><Icon name="sparkles" /> AI-офіціант допоможе з вибором</li>
      </ul>

      {shown.length > 0 && (
        <section className={styles.tastes}>
          <div className={styles.head}>
            <div>
              <p className="eyebrow">Смаки Provans</p>
              <h2>Що сьогодні до смаку?</h2>
            </div>
            <Link to="/menu" className="btn btn-outline">Усе меню <Icon name="arrow-right" /></Link>
          </div>
          <div className={styles.dishes}>
            {shown.map((dish) => <MenuCard key={dish.id} dish={dish} />)}
          </div>
        </section>
      )}

      {promo && (
        <section className={styles.promo}>
          <Icon name="utensils" size={28} className={styles.promoIcon} />
          <div className={styles.promoText}>
            <h2>{promo.title}</h2>
            <p>{promo.description ?? promo.items.map((i) => i.name).join(' + ')}</p>
          </div>
          <p className={styles.promoPrice}>{formatPrice(promo.price)}</p>
          <Link to="/offers" className="btn btn-outline">До пропозицій <Icon name="arrow-right" /></Link>
        </section>
      )}

      <section className={styles.venue}>
        <img src={location?.image_url ?? venueImage} alt="Кафе Provans" loading="lazy" />
        <div>
          <p className="eyebrow">Поруч із вами</p>
          <h2>Місце, куди хочеться повертатися</h2>
          <p className={styles.venueLead}>
            Тепле дерево, зелень навколо й аромат піци з печі. У Provans добре і за неспішним
            обідом, і за великим столом з близькими.
          </p>
          <p className={styles.banquet}>Плануєте особливу зустріч? Поговорімо про ваш бенкет.</p>
          <div className={styles.contacts}>
            {location?.phone && (
              <a className="btn btn-outline" href={telHref(location.phone)}>
                Зателефонувати <Icon name="phone" />
              </a>
            )}
            {instagram && <a href={instagram.url} target="_blank" rel="noreferrer">Наш Instagram ↗</a>}
          </div>
        </div>
      </section>
    </div>
  )
}
