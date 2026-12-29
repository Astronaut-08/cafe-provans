import { useDispatch } from 'react-redux'
import { itemAdded, itemDeleted, itemRemoved } from '../../../features/cart/cartSlice'
import { formatPrice } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import styles from './CartLineItem.module.css'

// item — рядок кошика; details — фото й опис зі свіжого меню
export default function CartLineItem({ item, details }) {
  const dispatch = useDispatch()
  const unit = item.type === 'promo' ? 'набір' : 'порція'

  return (
    <li className={styles.item}>
      <div className={styles.media}>
        {details?.image ? <img src={details.image} alt="" /> : <Icon name="utensils" size={28} />}
      </div>

      <div className={styles.info}>
        <h3>{item.name}</h3>
        {details?.text && <p>{details.text}</p>}
        <p>{formatPrice(item.price)} / {unit}</p>
      </div>

      <div className={styles.stepper}>
        <button type="button" aria-label={`Прибрати: ${item.name}`} onClick={() => dispatch(itemRemoved(item.key))}>
          <Icon name="minus" size={14} />
        </button>
        <span>{item.quantity}</span>
        <button type="button" aria-label={`Додати ще: ${item.name}`} onClick={() => dispatch(itemAdded(item))}>
          <Icon name="plus" size={14} />
        </button>
      </div>

      <p className={styles.price}>{formatPrice(item.price * item.quantity)}</p>

      <button
        type="button"
        className={styles.delete}
        aria-label={`Видалити з кошика: ${item.name}`}
        onClick={() => dispatch(itemDeleted(item.key))}
      >
        <Icon name="cancel" size={16} />
      </button>
    </li>
  )
}
