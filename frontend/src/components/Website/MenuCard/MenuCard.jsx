import { useDispatch, useSelector } from 'react-redux'
import { cartKey, itemAdded, itemRemoved, selectQuantity } from '../../../features/cart/cartSlice'
import { formatPrice } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import styles from './MenuCard.module.css'

export default function MenuCard({ dish }) {
  const dispatch = useDispatch()
  const key = cartKey('dish', dish.id)
  const quantity = useSelector(selectQuantity(key))
  const size = [dish.weight && `${dish.weight} г`, dish.diameter && `${dish.diameter} см`]
    .filter(Boolean)
    .join(' · ')
  const add = () => dispatch(itemAdded({ type: 'dish', id: dish.id, name: dish.name, price: dish.price }))

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        {dish.image_url ? (
          <img src={dish.image_url} alt={dish.name} loading="lazy" />
        ) : (
          <Icon name="utensils" size={40} />
        )}
        {dish.badge && <span className={styles.badge}>{dish.badge}</span>}
      </div>

      <div className={styles.body}>
        <h3 className={styles.title}>{dish.name}</h3>
        {size && <p className={styles.size}>{size}</p>}
        <p className={styles.description}>{dish.description}</p>

        <div className={styles.footer}>
          <span className={styles.price}>{formatPrice(dish.price)}</span>

          {!dish.is_available ? (
            <span className={styles.soldOut}>Немає в наявності</span>
          ) : quantity > 0 ? (
            <div className={styles.stepper}>
              <button type="button" aria-label={`Прибрати: ${dish.name}`} onClick={() => dispatch(itemRemoved(key))}>
                <Icon name="minus" size={14} />
              </button>
              <span>{quantity}</span>
              <button type="button" aria-label={`Додати ще: ${dish.name}`} onClick={add}>
                <Icon name="plus" size={15} />
              </button>
            </div>
          ) : (
            <button type="button" className={styles.add} aria-label={`Додати: ${dish.name}`} onClick={add}>
              <span>Додати</span>
              <Icon name="plus" size={15} />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
