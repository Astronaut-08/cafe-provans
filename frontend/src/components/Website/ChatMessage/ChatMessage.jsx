import { useDispatch } from 'react-redux'
import { itemAdded } from '../../../features/cart/cartSlice'
import { formatPrice } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import styles from './ChatMessage.module.css'

// Репліка чату. role: 'assistant' | 'user'; dish — страва з меню, яку радить офіціант
export default function ChatMessage({ role, text, dish }) {
  const dispatch = useDispatch()
  const size = dish && [dish.weight && `${dish.weight} г`, dish.diameter && `${dish.diameter} см`].filter(Boolean).join(' · ')

  return (
    <>
      <p className={`${styles.bubble} ${role === 'user' ? styles.user : ''}`}>{text}</p>

      {dish && (
        <>
          <div className={styles.dish}>
            <div className={styles.media}>
              {dish.image_url ? <img src={dish.image_url} alt="" /> : <Icon name="utensils" size={24} />}
            </div>
            <div>
              <p className={styles.name}>{dish.name}</p>
              {size && <p className={styles.size}>{size}</p>}
              <p className={styles.price}>{formatPrice(dish.price)}</p>
            </div>
          </div>
          <button
            type="button"
            className={`btn btn-primary ${styles.add}`}
            disabled={!dish.is_available}
            onClick={() => dispatch(itemAdded({ type: 'dish', id: dish.id, name: dish.name, price: dish.price }))}
          >
            Додати до кошика · {formatPrice(dish.price)}
          </button>
          <p className={styles.note}>Нічого не замовляю без вашого підтвердження.</p>
        </>
      )}
    </>
  )
}
