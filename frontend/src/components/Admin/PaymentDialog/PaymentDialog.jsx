import { useConfirmPaymentMutation } from '../../../features/orders/ordersApi'
import { formatPrice } from '../../../utils/format'
import Dialog from '../../Shared/Dialog/Dialog'
import PaymentConfirmationHeading from '../PaymentConfirmationHeading/PaymentConfirmationHeading'
import styles from './PaymentDialog.module.css'

const PROVIDERS = { cash: 'Готівка при отриманні', terminal: 'Термінал при отриманні' }

export default function PaymentDialog({ order, onClose }) {
  const [confirmPayment, { isLoading, error }] = useConfirmPaymentMutation()

  const confirm = async () => {
    const result = await confirmPayment(order.id)
    if (!result.error) onClose()
  }

  return (
    <Dialog label="Підтвердити отримання оплати?" onClose={onClose}>
      <PaymentConfirmationHeading orderNumber={order.order_number} provider={PROVIDERS[order.payments[0]?.provider]} />
      <p className={styles.sum}>
        Отримана сума <strong>{formatPrice(order.total_price)}</strong>
      </p>
      <p className={styles.text}>
        Після підтвердження оплата буде позначена як отримана. Статус замовлення не зміниться.
      </p>
      {error && <p className={styles.error} role="alert">{error.data?.error?.message ?? 'Не вдалося зберегти'}</p>}
      <div className={styles.actions}>
        <button type="button" className="btn btn-outline" onClick={onClose}>Назад</button>
        <button type="button" className="btn btn-primary" disabled={isLoading} onClick={confirm}>
          Підтвердити оплату
        </button>
      </div>
    </Dialog>
  )
}
