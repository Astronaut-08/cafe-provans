import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { selectCartTotal } from '../../../features/cart/cartSlice'
import { formatPrice } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import styles from './MobileCartBar.module.css'

export default function MobileCartBar() {
  const total = useSelector(selectCartTotal)

  return (
    <div className={styles.bar}>
      <Link to="/checkout" className={`btn btn-primary ${styles.button}`}>
        <Icon name="shopping-bag" />
        Кошик · {formatPrice(total)}
      </Link>
    </div>
  )
}
