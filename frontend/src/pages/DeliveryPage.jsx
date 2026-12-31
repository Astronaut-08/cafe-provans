import { Link } from 'react-router-dom'
import { useGetDeliveryQuery } from '../features/delivery/deliveryApi'
import { mapLink, mapSrc } from '../features/delivery/mapUrl'
import { useSelectedLocation } from '../features/location/useSelectedLocation'
import { formatPrice, ofCity } from '../utils/format'
import styles from './DeliveryPage.module.css'

export default function DeliveryPage() {
  const { location, isLoading, isError } = useSelectedLocation()
  const city = location?.city
  // currentData: після зміни міста не показуємо карту попереднього закладу
  const { currentData: delivery, isError: hasFailed, refetch } = useGetDeliveryQuery(location?.id, { skip: !location })

  const src = mapSrc(delivery?.map_url)
  const link = src ? mapLink(src) : null

  return (
    <div className={`container ${styles.page}`}>
      <nav className={styles.crumbs} aria-label="Навігаційний ланцюжок">
        <Link to="/">Головна</Link>
        <span aria-hidden="true">›</span>
        <span>Зона доставки</span>
      </nav>

      <h1>Зона доставки</h1>
      <p className={styles.lead}>
        Знайдіть свою адресу на карті{city && ` ${ofCity(city) ?? `міста ${city}`}`} й дізнайтеся, від якої суми
        доставка безкоштовна.
      </p>

      {!delivery ? (
        <div className={styles.state} role="status">
          {hasFailed || isError ? (
            <>
              <p>Не вдалося завантажити зони доставки.</p>
              {hasFailed && <button type="button" className="btn btn-outline" onClick={refetch}>Спробувати ще раз</button>}
            </>
          ) : (
            <p>{isLoading || location ? 'Завантажуємо зони…' : 'Зараз немає закладів, які приймають замовлення.'}</p>
          )}
        </div>
      ) : (
        <div className={styles.layout}>
          <section className={styles.map} aria-label="Карта зон доставки">
            {src ? (
              <iframe key={src} src={src} title={`Карта зон доставки${city ? ` · ${city}` : ''}`} allowFullScreen />
            ) : (
              <p className={styles.noMap}>
                Карта для цього закладу ще не додана. Зателефонуйте нам, і ми підкажемо вашу зону.
              </p>
            )}
            {link && (
              <div className={styles.mapBar}>
                {link.isMyMaps && <span>Google My Maps{city && ` · ${city}`}</span>}
                <a href={link.href} target="_blank" rel="noreferrer">
                  {link.isMyMaps ? 'Відкрити в Google My Maps' : 'Відкрити карту'} ↗
                </a>
              </div>
            )}
          </section>

          <section className={styles.terms}>
            <h2>Умови за зонами</h2>
            {delivery.zones.length > 0 ? (
              <>
                <p className={styles.hint}>
                  {delivery.delivery_price > 0
                    ? `Доставка ${formatPrice(delivery.delivery_price)}, мінімальна сума замовлення:`
                    : 'Безкоштовна доставка від суми замовлення:'}
                </p>
                <ul>
                  {delivery.zones.map((zone) => (
                    <li key={zone.code}>
                      <span className={`${styles.dot} ${styles[zone.code] ?? ''}`} aria-hidden="true" />
                      <span>{zone.name}</span>
                      <strong>{formatPrice(zone.min_order_amount)}</strong>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className={styles.hint}>Зони для цього закладу ще не внесені.</p>
            )}
            <div className={styles.pickup}>
              <h3>Лише самовивіз</h3>
              <p>
                {delivery.zones.length > 0
                  ? 'Якщо адреса поза зонами або сума замовлення нижча за мінімальну для вашої зони.'
                  : 'Поки що замовлення можна забрати із закладу.'}
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
