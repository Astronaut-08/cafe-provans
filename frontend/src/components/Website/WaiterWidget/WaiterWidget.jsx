import { useEffect, useRef, useState } from 'react'
import { useSelectedLocation } from '../../../features/location/useSelectedLocation'
import { telHref } from '../../../utils/format'
import WaiterChatMark from '../../Support/WaiterChatMark/WaiterChatMark'
import ChatMessage from '../ChatMessage/ChatMessage'
import styles from './WaiterWidget.module.css'

const GREETING = 'Вітаю! Я AI-офіціант Provans. Чат ще не підключений, тому порадити страву поки не можу.'
const NOT_READY = 'Поки що я не вмію відповідати. Перегляньте меню на сайті або зателефонуйте в заклад.'

// Поки що лише вигляд чату: відповіді прийдуть із бекенду, коли там з'явиться AI-ендпоінт
export default function WaiterWidget() {
  const [messages, setMessages] = useState([{ id: 0, role: 'assistant', text: GREETING }])
  const [draft, setDraft] = useState('')
  const { location } = useSelectedLocation()
  const dialog = useRef(null)
  const log = useRef(null)

  // Новий запис завжди має бути видно
  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight
  }, [messages])

  const send = (e) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    setMessages((list) => [
      ...list,
      { id: list.length, role: 'user', text },
      { id: list.length + 1, role: 'assistant', text: NOT_READY },
    ])
    setDraft('')
  }

  return (
    <div className={styles.widget}>
      <button type="button" className={styles.button} aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
        <WaiterChatMark />
        <span className={styles.text}>
          <strong>AI-офіціант</strong>
          <small className={styles.wide}>Порадити щось смачне?</small>
          <small className={styles.narrow}>Допоможу обрати</small>
        </span>
      </button>

      <dialog
        ref={dialog}
        className={styles.panel}
        aria-labelledby="waiter-title"
        // клік по затемненню (сам dialog, а не його вміст) закриває чат
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
      >
        <header className={styles.header}>
          <div>
            <h2 id="waiter-title">AI-офіціант</h2>
            <p>{location?.city && `${location.city} · `}меню вашого закладу</p>
          </div>
          <button type="button" aria-label="Закрити чат" onClick={() => dialog.current.close()}>×</button>
        </header>

        <div ref={log} className={styles.log} role="log">
          {messages.map((m) => <ChatMessage key={m.id} {...m} />)}
          {location?.phone && (
            <a className={styles.call} href={telHref(location.phone)}>Зателефонувати: {location.phone}</a>
          )}
        </div>

        <div className={styles.footer}>
          <form className={styles.form} onSubmit={send}>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ваше запитання…"
              aria-label="Ваше запитання"
              maxLength={500}
            />
            <button type="submit" aria-label="Надіслати">↑</button>
          </form>
          <p>AI може помилятися. Алергії уточнюйте із закладом.</p>
        </div>
      </dialog>
    </div>
  )
}
