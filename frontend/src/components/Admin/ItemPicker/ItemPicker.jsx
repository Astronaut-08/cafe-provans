import { useState } from 'react'
import { formatPrice } from '../../../utils/format'
import AdminSearch from '../AdminSearch/AdminSearch'
import Dialog from '../../Shared/Dialog/Dialog'
import styles from './ItemPicker.module.css'

// groups: [{ title, items: [{ key, name, hint, price, disabled }] }]; counts: { key: кількість }
export default function ItemPicker({ title, groups, counts, onAdd, onClose }) {
  const [search, setSearch] = useState('')
  const term = search.trim().toLocaleLowerCase('uk')
  const shown = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => i.name.toLocaleLowerCase('uk').includes(term)) }))
    .filter((g) => g.items.length > 0)

  return (
    <Dialog label={title} onClose={onClose} wide>
      <h2>{title}</h2>
      <AdminSearch label="Пошук за назвою" value={search} onChange={(e) => setSearch(e.target.value)} autoFocus />
      <div className={styles.list}>
        {shown.map((group) => (
          <section key={group.title}>
            <h3>{group.title}</h3>
            <ul>
              {group.items.map((item) => (
                <li key={item.key}>
                  <div>
                    <strong>{item.name}</strong>
                    <small>{item.hint}</small>
                  </div>
                  <span>{formatPrice(item.price)}</span>
                  <button type="button" className="btn btn-outline" disabled={item.disabled} onClick={() => onAdd(item)} aria-label={`Додати ${item.name}`}>
                    {item.disabled ? 'Немає' : counts[item.key] ? `Ще (${counts[item.key]})` : 'Додати'}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {shown.length === 0 && <p>Нічого не знайдено.</p>}
      </div>
      <button type="button" className={`btn btn-primary ${styles.done}`} onClick={onClose}>Готово</button>
    </Dialog>
  )
}
