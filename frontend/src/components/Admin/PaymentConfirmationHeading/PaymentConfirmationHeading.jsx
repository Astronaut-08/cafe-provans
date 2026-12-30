import styles from './PaymentConfirmationHeading.module.css'

export default function PaymentConfirmationHeading({ orderNumber, provider }) {
  return (
    <div className={styles.heading}>
      <h2>Підтвердити отримання оплати?</h2>
      <p>Замовлення {orderNumber}{provider && ` · ${provider}`}</p>
    </div>
  )
}
