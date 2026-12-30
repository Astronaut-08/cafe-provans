import { Field, Form, Formik, useFormikContext } from 'formik'
import { useRef, useState } from 'react'
import { describeOffer } from '../../../features/offers/describe'
import { useCreatePromotionMutation, useUpdatePromotionMutation } from '../../../features/offers/offersApi'
import { formatPrice } from '../../../utils/format'
import Icon from '../../Shared/Icon/Icon'
import StatusBadge from '../../Shared/StatusBadge/StatusBadge'
import Switch from '../../Shared/Switch/Switch'
import TextInput from '../../Shared/TextInput/TextInput'
import UnsavedGuard from '../../Shared/UnsavedGuard/UnsavedGuard'
import ItemPicker from '../ItemPicker/ItemPicker'
import styles from './OfferEditor.module.css'

const toValues = (offer) => ({
  title: offer?.title ?? '',
  description: offer?.description ?? '',
  items: offer?.items ?? [],
  custom_price: offer?.custom_price ?? '',
  location_ids: offer?.location_ids.map(String) ?? [],
  period: offer?.start_date || offer?.end_date ? 'dates' : 'open',
  start_date: offer?.start_date ?? '',
  end_date: offer?.end_date ?? '',
  start_time: offer?.start_time?.slice(0, 5) ?? '',
  end_time: offer?.end_time?.slice(0, 5) ?? '',
  show_on_home: offer?.show_on_home ?? false,
  pause_if_unavailable: offer?.pause_if_unavailable ?? true,
})

const toBody = (v) => ({
  title: v.title.trim(),
  description: v.description.trim() || null,
  items: v.items,
  custom_price: v.custom_price === '' ? null : Number(v.custom_price),
  location_ids: v.location_ids.map(Number),
  start_date: (v.period === 'dates' && v.start_date) || null,
  end_date: (v.period === 'dates' && v.end_date) || null,
  start_time: v.start_time || null,
  end_time: v.end_time || null,
  show_on_home: v.show_on_home,
  pause_if_unavailable: v.pause_if_unavailable,
})

function validate(v) {
  const errors = {}
  if (!v.title.trim()) errors.title = 'Вкажіть назву'
  if (v.custom_price !== '' && (v.custom_price < 0 || v.custom_price > 100000)) errors.custom_price = 'Від 0 до 100 000'
  if (v.period === 'dates' && v.start_date && v.end_date && v.start_date > v.end_date) {
    errors.end_date = 'Раніше за початок'
  }
  return errors
}

function Composition({ dishes, categories, details }) {
  const { values, setFieldValue } = useFormikContext()
  const [isPicking, setPicking] = useState(false)

  const setQuantity = (dishId, quantity) =>
    setFieldValue(
      'items',
      quantity > 0
        ? values.items.map((i) => (i.dish_id === dishId ? { ...i, quantity: Math.min(quantity, 50) } : i))
        : values.items.filter((i) => i.dish_id !== dishId),
    )

  const add = ({ dishId }) => {
    const found = values.items.find((i) => i.dish_id === dishId)
    if (found) setQuantity(dishId, found.quantity + 1)
    else setFieldValue('items', [...values.items, { dish_id: dishId, quantity: 1 }])
  }

  return (
    <div className={styles.composition}>
      <h3>Склад набору</h3>
      <ul>
        {details.items.map(({ dish, quantity }) => (
          <li key={dish.id}>
            <span>{dish.name} · {formatPrice(dish.price)}</span>
            <button type="button" aria-label={`Менше: ${dish.name}`} onClick={() => setQuantity(dish.id, quantity - 1)}>−</button>
            <b>{quantity} порц.</b>
            <button type="button" aria-label={`Більше: ${dish.name}`} onClick={() => setQuantity(dish.id, quantity + 1)}>+</button>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-outline" onClick={() => setPicking(true)}>
        <Icon name="plus" size={16} /> Змінити склад
      </button>
      {isPicking && (
        <ItemPicker
          title="Склад набору"
          groups={categories.map((c) => ({
            title: c.name,
            items: dishes
              .filter((d) => d.category_id === c.id)
              .map((d) => ({
                key: d.id, dishId: d.id, name: d.name, price: d.price,
                hint: d.is_available ? (d.weight ? `${d.weight} г` : '') : 'знята з продажу',
              })),
          }))}
          counts={Object.fromEntries(values.items.map((i) => [i.dish_id, i.quantity]))}
          onAdd={add}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  )
}

function Fields({ offer, dishes, categories, locations }) {
  const { values } = useFormikContext()
  const details = describeOffer({ ...toBody(values), status: offer?.status ?? 'draft' }, dishes)

  return (
    <>
      <TextInput name="title" label="Назва" maxLength={200} />
      <TextInput name="description" label="Опис пропозиції" as="textarea" rows={3} maxLength={2000} />
      <Composition dishes={dishes} categories={categories} details={details} />

      <div className={styles.pair}>
        <TextInput name="custom_price" label="Ціна набору, ₴" type="number" min="0" step="0.01" placeholder="сума страв" />
        <div className={styles.readonly}>
          <label htmlFor="offer-total">Окремо, ₴ · автоматично</label>
          <input id="offer-total" value={details.total} readOnly />
        </div>
      </div>
      <p className={styles.savings}>
        <span>Економія гостя</span>
        <span>{formatPrice(Math.max(details.total - details.price, 0))}</span>
      </p>

      <fieldset className={styles.cities}>
        <legend>Доступність акції за містами</legend>
        <p className={styles.hint}>Оберіть міста, де цей набір можна замовити.</p>
        {locations.map((location) => (
          <label key={location.id}>
            <Field type="checkbox" name="location_ids" value={String(location.id)} />
            <span>{location.city ?? location.name}{!location.is_active && ' · заклад вимкнений'}</span>
          </label>
        ))}
        <p className={styles.hint}>
          Акція діє лише в обраних містах, де доступні всі страви набору. Нові міста не додаються автоматично.
        </p>
      </fieldset>

      <div className={styles.schedule}>
        <h3>Розклад публікації</h3>
        <TextInput name="period" label="Період" as="select">
          <option value="open">Без дати завершення</option>
          <option value="dates">Обмежений датами</option>
        </TextInput>
        {values.period === 'dates' && (
          <div className={styles.pair}>
            <TextInput name="start_date" label="З дати" type="date" />
            <TextInput name="end_date" label="По дату" type="date" />
          </div>
        )}
        <div className={styles.pair}>
          <TextInput name="start_time" label="Початок щодня" type="time" />
          <TextInput name="end_time" label="Завершення" type="time" />
        </div>
      </div>
      <Field as={Switch} type="checkbox" name="show_on_home" label="Показувати на головній" hint={`Банер «${values.title || 'без назви'}».`} />
      <Field as={Switch} type="checkbox" name="pause_if_unavailable" label="Призупиняти без складників" hint="Не пропонувати набір із недоступною стравою." />
    </>
  )
}

export default function OfferEditor({ offer, dishes, categories, locations, onCreated, onClose }) {
  const [initialValues] = useState(() => toValues(offer))
  const [createPromotion] = useCreatePromotionMutation()
  const [updatePromotion] = useUpdatePromotionMutation()
  const [error, setError] = useState(null)
  const skipGuard = useRef(false)
  const nextStatus = useRef(null) // яку кнопку натиснули
  const status = offer?.status

  const submit = async (values, { resetForm }) => {
    setError(null)
    const body = { ...toBody(values), status: nextStatus.current ?? status ?? 'draft' }
    const result = offer ? await updatePromotion({ id: offer.id, ...body }) : await createPromotion(body)
    if (result.error) {
      setError(result.error.data?.error?.message ?? 'Не вдалося зберегти')
      return
    }
    resetForm({ values })
    if (!offer) {
      skipGuard.current = true
      onCreated(result.data.id)
    }
  }

  return (
    <Formik initialValues={initialValues} validate={validate} onSubmit={submit}>
      {({ dirty, isSubmitting, resetForm, submitForm }) => {
        const save = (next) => {
          nextStatus.current = next
          submitForm()
        }
        return (
          <Form
            className={styles.editor}
            noValidate
            aria-label={offer ? 'Редагування набору' : 'Новий набір'}
            // Enter у полі не публікує акцію сам по собі
            onKeyDown={(e) => e.key === 'Enter' && e.target.tagName === 'INPUT' && e.preventDefault()}
          >
            <UnsavedGuard skip={skipGuard} />
            <header className={styles.header}>
              <h2>{offer ? 'Редагування набору' : 'Новий набір'}</h2>
              {dirty && <StatusBadge tone="warning">Незбережені зміни</StatusBadge>}
            </header>
            <p className={styles.hint}>
              Зміни з’являться на сайті після «{status === 'active' ? 'Опублікувати зміни' : 'Опублікувати'}». «Чернетка» зберігає й прибирає акцію із сайту.
            </p>

            <Fields offer={offer} dishes={dishes} categories={categories} locations={locations} />

            {error && <p className={styles.error} role="alert">{error}</p>}
            <div className={styles.actions}>
              <button type="button" className="btn btn-primary" disabled={isSubmitting} onClick={() => save('active')}>
                {status === 'active' ? 'Опублікувати зміни' : 'Опублікувати'}
              </button>
              <button type="button" className="btn btn-outline" disabled={isSubmitting} onClick={() => save('draft')}>
                Чернетка
              </button>
            </div>
            <div className={styles.links}>
              <button
                type="button"
                disabled={!dirty}
                onClick={() => {
                  setError(null)
                  resetForm()
                }}
              >
                Скасувати зміни
              </button>
              {status === 'active' && <button type="button" onClick={() => save('paused')}>Поставити на паузу</button>}
              {offer && status !== 'archived' && <button type="button" onClick={() => save('archived')}>В архів</button>}
              {!offer && (
                <button
                  type="button"
                  onClick={() => {
                    skipGuard.current = true
                    onClose()
                  }}
                >
                  Закрити
                </button>
              )}
            </div>
          </Form>
        )
      }}
    </Formik>
  )
}
