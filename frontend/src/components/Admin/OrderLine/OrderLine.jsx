import { useState } from 'react'
import { formatPrice } from '../../../utils/format'
import styles from './OrderLine.module.css'

export default function OrderLine({ item, onChange, onRemove }) {
  const [isEditing, setEditing] = useState(false)

  return (
    <li className={styles.line}>
      <div className={styles.info}>
        <strong>{item.name}</strong>
        {isEditing ? (
          <input
            autoFocus
            value={item.note}
            maxLength={250}
            placeholder="Наприклад: без гострого"
            aria-label={`Примітка: ${item.name}`}
            onChange={(e) => onChange({ ...item, note: e.target.value })}
            onBlur={() => setEditing(false)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault() // Enter тут не має створювати замовлення
              setEditing(false)
            }}
          />
        ) : (
          <button type="button" className={styles.note} onClick={() => setEditing(true)}>
            {item.kind} · {item.note ? `примітка: ${item.note}` : 'без примітки'}
          </button>
        )}
      </div>
      <div className={styles.stepper}>
        <button
          type="button"
          aria-label={`Менше: ${item.name}`}
          onClick={() => (item.quantity > 1 ? onChange({ ...item, quantity: item.quantity - 1 }) : onRemove())}
        >
          −
        </button>
        <span aria-label="Кількість">{item.quantity}</span>
        <button
          type="button"
          aria-label={`Більше: ${item.name}`}
          disabled={item.quantity >= 50}
          onClick={() => onChange({ ...item, quantity: item.quantity + 1 })}
        >
          +
        </button>
      </div>
      <span className={styles.price}>{formatPrice(item.price * item.quantity)}</span>
    </li>
  )
}
