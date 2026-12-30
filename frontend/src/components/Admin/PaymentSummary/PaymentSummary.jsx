import { useState } from 'react'
import { PAYMENT_PROVIDER, PAYMENT_STATUS } from '../../../features/orders/labels'
import { formatPrice } from '../../../utils/format'
import StatusBadge from '../../Shared/StatusBadge/StatusBadge'
import PaymentDialog from '../PaymentDialog/PaymentDialog'
import styles from './PaymentSummary.module.css'

export default function PaymentSummary({ order, canConfirm }) {
  const [isConfirming, setConfirming] = useState(false)
  const provider = PAYMENT_PROVIDER[order.payments[0]?.provider]
  const isPaid = order.payment_status === 'paid'
  const isDue = !isPaid && order.status !== 'cancelled'

  return (
    <section className={styles.payment}>
      <div className={styles.head}>
        <h3>Оплата{provider && ` · ${provider}`}</h3>
        <StatusBadge tone={isPaid ? 'success' : isDue ? 'warning' : 'neutral'}>
          {PAYMENT_STATUS[order.payment_status]}
        </StatusBadge>
      </div>

      {canConfirm && isDue && (
        <>
          <p>Підтвердьте лише після отримання {formatPrice(order.total_price)}. Це не змінює статус замовлення.</p>
          <button type="button" className="btn btn-outline" onClick={() => setConfirming(true)}>
            Підтвердити отримання
          </button>
        </>
      )}
      {isConfirming && <PaymentDialog order={order} onClose={() => setConfirming(false)} />}
    </section>
  )
}
