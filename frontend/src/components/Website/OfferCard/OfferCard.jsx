import { useDispatch } from 'react-redux'
import { itemAdded } from '../../../features/cart/cartSlice'
import { formatPrice } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import styles from './OfferCard.module.css'

export default function OfferCard({ promo, image, weight, featured = false }) {
  const dispatch = useDispatch()
  const add = () => dispatch(itemAdded({ type: 'promo', id: promo.id, name: promo.title, price: promo.price }))
  const items = promo.items.map((i) => (i.quantity > 1 ? `${i.quantity} × ${i.name}` : i.name)).join(' + ')

  return (
    <article className={`${styles.card} ${featured ? styles.featured : ''}`}>
      <div className={styles.media}>
        {image ? <img src={image} alt="" /> : <Icon name="utensils" size={48} />}
      </div>

      <div className={styles.body}>
        <h2 className={styles.title}>{promo.title}</h2>
        <p className={styles.description}>{promo.description ?? items}</p>
        <p className={styles.meta}>{weight ? `${items} · ${weight} г` : items}</p>

        <div className={styles.buy}>
          <p>
            <span className={styles.price}>{formatPrice(promo.price)}</span>
            {promo.savings > 0 && <s className={styles.old}>{formatPrice(promo.items_total)}</s>}
          </p>
          <button
            type="button"
            className={`btn btn-primary ${styles.button}`}
            disabled={promo.has_unavailable_items}
            onClick={add}
          >
            {promo.has_unavailable_items ? 'Тимчасово недоступно' : <>Додати набір <Icon name="plus" size={15} /></>}
          </button>
        </div>
      </div>
    </article>
  )
}
