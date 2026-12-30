import { Field, Form, Formik, useFormikContext } from 'formik'
import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import ItemPicker from '../../components/Admin/ItemPicker/ItemPicker'
import OrderLine from '../../components/Admin/OrderLine/OrderLine'
import TextInput from '../../components/Shared/TextInput/TextInput'
import { isPhone } from '../../features/checkout/validation'
import { useGetMenuQuery } from '../../features/menu/menuApi'
import { useCreateOrderMutation } from '../../features/orders/ordersApi'
import { useGetPromotionsQuery } from '../../features/promotions/promotionsApi'
import { formatPrice } from '../../utils/format'
import shared from './admin.module.css'
import styles from './NewOrderPage.module.css'

function validate(v) {
  const errors = {}
  if (!v.location_id) errors.location_id = 'Оберіть заклад'
  if (!isPhone(v.phone)) errors.phone = 'Вкажіть номер телефону, наприклад +380 67 123 45 67'
  if (v.fulfillment === 'delivery') {
    if (!v.city.trim()) errors.city = 'Вкажіть місто'
    if (!v.street.trim()) errors.street = 'Вкажіть вулицю'
    if (!v.building.trim()) errors.building = 'Вкажіть будинок'
  }
  if (v.items.length === 0) errors.items = 'Додайте хоча б одну позицію'
  return errors
}

const toBody = (v) => ({
  location_id: Number(v.location_id),
  customer: { phone: v.phone.trim(), full_name: v.full_name.trim() || null },
  fulfillment_type: v.fulfillment,
  delivery:
    v.fulfillment === 'delivery'
      ? { city: v.city.trim(), street: v.street.trim(), building: v.building.trim(), details: v.details.trim() || null }
      : null,
  items: v.items.map((i) => ({
    ...(i.dishId ? { dish_id: i.dishId } : { promotion_id: i.promotionId }),
    quantity: i.quantity,
    note: i.note.trim() || null,
  })),
  payment_method: v.payment,
  staff_notes: v.staff_notes.trim() || null,
})

function Segment({ name, label, options }) {
  return (
    <fieldset className={styles.segment}>
      <legend>{label}</legend>
      {options.map(([value, text]) => (
        <label key={value}>
          <Field type="radio" name={name} value={value} />
          <span>{text}</span>
        </label>
      ))}
    </fieldset>
  )
}

function Positions() {
  const { values, errors, submitCount, setFieldValue } = useFormikContext()
  const [isPicking, setPicking] = useState(false)
  const locationId = Number(values.location_id)
  const { currentData: menu } = useGetMenuQuery(locationId, { skip: !locationId })
  const { currentData: promotions = [] } = useGetPromotionsQuery(locationId, { skip: !locationId })

  const groups = [
    {
      title: 'Чинні акції',
      items: promotions.map((p) => ({
        key: `p${p.id}`, promotionId: p.id, kind: 'Акція', name: p.title, price: p.price,
        hint: p.items.map((i) => i.name).join(' + '), disabled: p.has_unavailable_items,
      })),
    },
    ...(menu?.categories ?? []).map((c) => ({
      title: c.name,
      items: c.dishes.map((d) => ({
        key: `d${d.id}`, dishId: d.id, kind: 'Страва', name: d.name, price: d.price,
        hint: d.weight ? `${d.weight} г` : '', disabled: !d.is_available,
      })),
    })),
  ]

  const setItems = (items) => setFieldValue('items', items)
  const add = ({ key, dishId, promotionId, kind, name, price }) => {
    const found = values.items.some((i) => i.key === key)
    setItems(
      found
        ? values.items.map((i) => (i.key === key ? { ...i, quantity: Math.min(i.quantity + 1, 50) } : i))
        : [...values.items, { key, dishId, promotionId, kind, name, price, quantity: 1, note: '' }],
    )
  }

  return (
    <section className={styles.card}>
      <div className={styles.cardHead}>
        <h2>Позиції замовлення</h2>
        <button type="button" className={`btn btn-outline ${shared.button}`} disabled={!locationId} onClick={() => setPicking(true)}>
          Додати позицію
        </button>
      </div>
      <p className={styles.hint}>Додайте страву або чинну акцію обраного закладу.</p>

      {values.items.length > 0 && (
        <ul className={styles.lines}>
          {values.items.map((item) => (
            <OrderLine
              key={item.key}
              item={item}
              onChange={(next) => setItems(values.items.map((i) => (i.key === item.key ? next : i)))}
              onRemove={() => setItems(values.items.filter((i) => i.key !== item.key))}
            />
          ))}
        </ul>
      )}
      {submitCount > 0 && errors.items && <p className={styles.error} role="alert">{errors.items}</p>}

      <TextInput name="staff_notes" label="Нотатка персоналу" maxLength={1000} />

      {isPicking && (
        <ItemPicker
          title="Додати позицію"
          groups={groups}
          counts={Object.fromEntries(values.items.map((i) => [i.key, i.quantity]))}
          onAdd={add}
          onClose={() => setPicking(false)}
        />
      )}
    </section>
  )
}

export default function NewOrderPage() {
  const navigate = useNavigate()
  const { user, venueId, locations } = useOutletContext()
  const [createOrder, { error }] = useCreateOrderMutation()
  const isAdmin = user.role === 'admin'
  const defaultId = venueId ?? (locations.length === 1 ? locations[0].id : '')

  const submit = async (values) => {
    const result = await createOrder(toBody(values))
    if (result.data) navigate(`/admin/orders?order=${result.data.id}`)
  }

  // Список закладів приходить пізніше за сторінку, а початкові значення Formik бере один раз
  if (locations.length === 0) return <p className={shared.status}>Завантаження…</p>

  const problems = error?.data?.error?.code === 'invalid_items' ? error.data.error.details : []

  return (
    <>
      <div className={shared.head}>
        <div>
          <h1>Ручне замовлення</h1>
          <p>Оформлення для гостя · доступно офіціанту й адміністратору</p>
        </div>
      </div>

      <Formik
        initialValues={{
          location_id: String(defaultId), phone: '', full_name: '', fulfillment: 'pickup', city: '', street: '',
          building: '', details: '', items: [], staff_notes: '', payment: 'cash',
        }}
        validate={validate}
        onSubmit={submit}
      >
        {({ values, isSubmitting, setFieldValue }) => {
          const total = values.items.reduce((sum, i) => sum + i.price * i.quantity, 0)
          return (
            <Form className={styles.layout} noValidate>
              <div className={styles.column}>
                <section className={styles.card}>
                  <h2>Гість та отримання</h2>
                  <TextInput
                    name="location_id"
                    label="Заклад *"
                    as="select"
                    disabled={!isAdmin}
                    onChange={(e) => {
                      setFieldValue('location_id', e.target.value)
                      setFieldValue('items', []) // меню й ціни в іншому закладі свої
                    }}
                  >
                    <option value="">Оберіть заклад</option>
                    {locations.map((l) => <option key={l.id} value={l.id}>{l.name}{l.city && ` · ${l.city}`}</option>)}
                  </TextInput>
                  <div className={styles.pair}>
                    <TextInput name="phone" label="Телефон гостя *" type="tel" maxLength={30} placeholder="+380 67 123 45 67" />
                    <TextInput name="full_name" label="Ім’я гостя" maxLength={200} />
                  </div>
                  <Segment name="fulfillment" label="Тип отримання *" options={[['pickup', 'Самовивіз'], ['delivery', 'Доставка']]} />
                  {values.fulfillment === 'delivery' && (
                    <>
                      <div className={styles.pair}>
                        <TextInput name="city" label="Місто або село *" maxLength={100} />
                        <TextInput name="street" label="Вулиця *" maxLength={150} />
                      </div>
                      <div className={styles.pair}>
                        <TextInput name="building" label="Будинок, квартира *" maxLength={30} />
                        <TextInput name="details" label="Під’їзд, поверх, домофон" maxLength={200} />
                      </div>
                    </>
                  )}
                  <p className={styles.hint}>
                    Для доставки вкажіть місто, вулицю й будинок. Сервер перевірить зону та мінімальну суму.
                  </p>
                </section>

                <Positions />
              </div>

              <aside className={`${styles.card} ${styles.summary}`}>
                <h2>Оплата й підсумок</h2>
                <Segment name="payment" label="Спосіб оплати при отриманні *" options={[['cash', 'Готівка'], ['terminal', 'Термінал']]} />
                <dl>
                  <div><dt>Позиції</dt><dd>{formatPrice(total)}</dd></div>
                  <div><dt>Доставка</dt><dd>{formatPrice(0)}</dd></div>
                  <div className={styles.total}><dt>Попередньо</dt><dd>{formatPrice(total)}</dd></div>
                </dl>
                <p className={styles.hint}>Остаточну суму підтвердить сервер після створення замовлення.</p>
                {error && (
                  <div className={styles.error} role="alert">
                    <p>{error.data?.error?.message ?? 'Не вдалося створити замовлення'}</p>
                    {problems.map((p) => p.name && <p key={p.name}>· {p.name}</p>)}
                  </div>
                )}
                <div className={styles.actions}>
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    {isSubmitting ? 'Створюємо…' : 'Створити замовлення'}
                  </button>
                  <button type="button" className="btn btn-outline" onClick={() => navigate('/admin/orders')}>Назад</button>
                </div>
              </aside>
            </Form>
          )
        }}
      </Formik>
    </>
  )
}
