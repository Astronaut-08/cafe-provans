import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import styles from './Dialog.module.css'

// Модальне вікно на нативному <dialog>: фокус, Esc і затемнення дає браузер.
// Портал у body, щоб стилі блоку, з якого вікно відкрили, не «протікали» всередину
export default function Dialog({ label, onClose, children, wide }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
  }, [])

  return createPortal(
    <dialog
      ref={ref}
      className={`${styles.dialog} ${wide ? styles.wide : ''}`}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // клік по затемненню: ціллю є сам <dialog>, бо вміст лежить у внутрішньому блоці
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={styles.body}>{children}</div>
    </dialog>,
    document.body,
  )
}
