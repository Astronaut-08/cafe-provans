import { Link } from 'react-router-dom'
import pizzaImage from '../assets/home/hero.jpg'
import venueImage from '../assets/home/venue.jpg'
import Icon from '../components/Shared/Icon/Icon'
import { useSelectedLocation } from '../features/location/useSelectedLocation'
import { formatHours, inCity, telHref } from '../utils/format'
import styles from './AboutPage.module.css'

export default function AboutPage() {
  const { location } = useSelectedLocation()
  const city = location?.city
  const hours = formatHours(location)

  return (
    <div className="container">
      <nav className={styles.crumbs} aria-label="Навігаційний ланцюжок">
        <Link to="/">Головна</Link>
        <span aria-hidden="true">›</span>
        <span>Про нас</span>
      </nav>

      <section className={styles.intro}>
        <div>
          <p className="eyebrow">Кафе{city && ` · ${city}`}</p>
          <h1>Місце для <br />теплих зустрічей</h1>
          <p className={styles.lead}>
            Provans — кафе{city && ` ${inCity(city) ?? `у місті ${city}`}`}, куди можна зайти на неспішний обід
            або зібратися за великим столом із близькими. Тут пахне піцою з печі, а тепле дерево й зелень
            додають затишку.
          </p>
          {(city || hours) && (
            <p className={styles.meta}>
              {city && <strong>{city}</strong>}
              {city && hours && <span aria-hidden="true">·</span>}
              {hours && <span>Щодня {hours}</span>}
            </p>
          )}
        </div>
        <img src={location?.image_url ?? venueImage} alt="Кафе Provans" />
      </section>

      <section className={styles.kitchen}>
        <div className={styles.kitchenText}>
          <p className="eyebrow">Кухня Provans</p>
          <h2>Піца з дров’яної печі</h2>
          <p className={styles.lead}>
            Піца з хрусткою скоринкою — те, з чого варто почати знайомство з нашим меню. А якщо хочеться
            іншого, є вок, салати й десерти. Страви можна взяти із собою або замовити доставку.
          </p>
        </div>
        <img src={pizzaImage} alt="Піца з дров’яної печі" loading="lazy" />
        <Link to="/menu" className={`btn btn-primary ${styles.toMenu}`}>
          Перейти до меню <Icon name="arrow-right" />
        </Link>
      </section>

      <section className={styles.meet}>
        <div>
          <p className="eyebrow">Зустрічі в Provans</p>
          <h2>Зберімося за одним столом</h2>
          <p className={styles.lead}>Плануєте бенкет або особливу зустріч? Зателефонуйте, щоб обговорити деталі.</p>
        </div>
        {location?.phone && (
          <div className={styles.call}>
            <a className="btn btn-outline" href={telHref(location.phone)}>
              Зателефонувати <Icon name="phone" />
            </a>
            <p>{location.phone}</p>
          </div>
        )}
      </section>
    </div>
  )
}
