import { FormikProvider, useFormik } from 'formik'
import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import Icon from '../components/Shared/Icon/Icon'
import CartLineItem from '../components/Website/CartLineItem/CartLineItem'
import CheckoutField from '../components/Website/CheckoutField/CheckoutField'
import MenuIntro from '../components/Website/MenuIntro/MenuIntro'
import OrderPlaced from '../components/Website/OrderPlaced/OrderPlaced'
import OrderSummary from '../components/Website/OrderSummary/OrderSummary'
import PaymentOptions from '../components/Website/PaymentOptions/PaymentOptions'
import { cartCleared, itemsDeleted, pricesRefreshed, selectCartCount, selectCartTotal } from '../features/cart/cartSlice'
import { buildOrderBody, createAttempt, describeOrderError } from '../features/checkout/orderRequest'
import { clearPlaced, readPlaced, writePlaced } from '../features/checkout/placedOrder'
import { parseAddress, validateCheckout } from '../features/checkout/validation'
import { useCheckAddressMutation, useGetDeliveryQuery } from '../features/delivery/deliveryApi'
import { useSelectedLocation } from '../features/location/useSelectedLocation'
import { useDishes } from '../features/menu/useDishes'
import { usePlaceOrderMutation } from '../features/orders/ordersApi'
import { useGetPromotionsQuery } from '../features/promotions/promotionsApi'
import { formatPrice, plural } from '../utils/format'
import styles from './CheckoutPage.module.css'

const OTHER_CITY = '__other'
const OUT_OF_ZONE = ['outside_zones', 'not_configured']
const ADDRESS_HINTS = {
  street_required: 'У цьому місті доставляємо лише на окремі вулиці — перевірте назву вулиці.',
  ambiguous_street: 'Уточніть тип вулиці: вул., пров. чи просп.',
}

const initialValues = {
  name: '', phone: '', fulfillment: 'delivery', city: '', cityOther: '', address: '',
  flat: '', entrance: '', time: 'agree', payment: 'cash', comment: '', cutlery: false, consent: false,
}

// Фото, опис і актуальна ціна для рядків кошика беруться зі свіжого меню й акцій
function useLineDetails(locationId) {
  const { dishes } = useDishes()
  const { currentData: promotions = [] } = useGetPromotionsQuery(locationId, { skip: !locationId })

  const lineDetails = (item) => {
    if (item.type === 'dish') {
      const dish = dishes.find((d) => d.id === item.id)
      return dish && {
        image: dish.image_url,
        text: [dish.weight && `${dish.weight} г`, dish.diameter && `${dish.diameter} см`].filter(Boolean).join(' · '),
      }
    }
    const promo = promotions.find((p) => p.id === item.id)
    return promo && {
      image: dishes.find((d) => d.id === promo.items[0]?.dish_id)?.image_url,
      text: promo.items.map((i) => i.name).join(' + '),
    }
  }

  // Ціна рядка в чинному меню; undefined, якщо позиції в меню вже немає (про це скаже бекенд при відправці)
  const livePrice = useCallback(
    (item) => (item.type === 'dish' ? dishes : promotions).find((x) => x.id === item.id)?.price,
    [dishes, promotions],
  )

  return { lineDetails, livePrice }
}

export default function CheckoutPage() {
  const { location } = useSelectedLocation()
  const items = useSelector((state) => state.cart.items)
  const count = useSelector(selectCartCount)
  const subtotal = useSelector(selectCartTotal)
  const dispatch = useDispatch()
  const { lineDetails, livePrice } = useLineDetails(location?.id)
  const { currentData: deliveryInfo } = useGetDeliveryQuery(location?.id, { skip: !location })
  const [checkAddress, checkState] = useCheckAddressMutation()
  const [placeOrder, orderState] = usePlaceOrderMutation()
  const [attempt] = useState(createAttempt) // ключ від дубля: той самий, поки тіло запиту не змінилося
  const inFlight = useRef(false)            // друге натискання до відповіді ігноруємо
  const [failure, setFailure] = useState(null)
  const pricesUpdated = useSelector((state) => state.cart.pricesChanged)
  // Підтвердження прийнятого замовлення переживає оновлення сторінки; якщо в кошику вже нове, воно не потрібне
  const [placed, setPlaced] = useState(() => (items.length === 0 ? readPlaced() : null))

  // Кошик міг лежати в localStorage днями: беремо ціни з чинного меню. Сума, яку бачить гість, збігається з тією,
  // що порахує бекенд (остаточна все одно його).
  useEffect(() => {
    const fresh = {}
    for (const item of items) {
      const price = livePrice(item)
      if (price !== undefined && price !== item.price) fresh[item.key] = price
    }
    if (Object.keys(fresh).length > 0) dispatch(pricesRefreshed(fresh))
  }, [items, livePrice, dispatch])

  const cities = [...new Set([
    location?.city,
    ...(deliveryInfo?.zones.flatMap((z) => z.areas.map((a) => a.city)) ?? []),
  ].filter(Boolean))]

  // Усе, що залежить від адреси: чи перевірена саме вона і який спосіб отримання доступний
  function resolve(values) {
    const city = values.city === OTHER_CITY ? values.cityOther.trim() : values.city || location?.city || ''
    const street = parseAddress(values.address)?.street ?? values.address.trim()
    const args = checkState.originalArgs
    const isCurrent = args?.locationId === location?.id && args?.city === city && args?.street === street
    const check = isCurrent ? checkState.data : undefined
    const isOutside = OUT_OF_ZONE.includes(check?.reason)
    const fulfillment = isOutside ? 'pickup' : values.fulfillment
    const needsCheck = fulfillment === 'delivery' && !check?.deliverable
    return {
      city, street, check, isOutside, fulfillment, needsCheck,
      hasFailed: isCurrent && checkState.isError,
    }
  }

  const formik = useFormik({
    initialValues,
    validate: (values) => {
      const { city, fulfillment, needsCheck } = resolve(values)
      return validateCheckout(values, {
        stage: needsCheck ? 'address' : 'order',
        delivery: fulfillment === 'delivery',
        city,
      })
    },
    onSubmit: async (values, helpers) => {
      const { city, street, needsCheck, fulfillment } = resolve(values)
      if (needsCheck) {
        helpers.setTouched({}, false)
        checkAddress({ locationId: location.id, city, street })
        return
      }
      if (inFlight.current) return // подвійне натискання: запит уже летить
      inFlight.current = true
      setFailure(null)
      try {
        const body = buildOrderBody({ values, items, fulfillment, city })
        const result = await placeOrder({
          locationId: location.id,
          idempotencyKey: attempt.keyFor(location.id, body),
          body,
        })
        if (result.error) {
          const problem = describeOrderError(result.error)
          setFailure(problem)
          // Адреса чи сума більше не підходять бекенду: перевіряємо адресу заново
          if (['delivery_unavailable', 'below_minimum_order'].includes(problem.code)) checkState.reset()
          // Ключ зайнятий іншим тілом: наступна спроба має бути з новим
          if (problem.code === 'idempotency_key_reused') attempt.reset()
          return
        }
        // Номер і суму віддав сервер
        const confirmation = {
          orderNumber: result.data.order_number,
          total: result.data.total_price,
          fulfillment,
          paymentMethod: values.payment,
        }
        writePlaced(confirmation)
        attempt.reset()
        // Спершу екран підтвердження, потім порожній кошик: інакше на мить блимне «Кошик поки порожній»
        flushSync(() => setPlaced(confirmation))
        dispatch(cartCleared())
      } finally {
        inFlight.current = false
      }
    },
  })

  const { values, setFieldValue } = formik
  const { check, isOutside, fulfillment, needsCheck, hasFailed } = resolve(values)
  const isDelivery = fulfillment === 'delivery'
  const minimum = isDelivery && check?.deliverable ? check.zone.min_order_amount : 0
  const isBelowMinimum = subtotal < minimum

  const changeAddress = () => {
    checkState.reset()
    setFieldValue('address', '')
  }

  // Позиції, яких бекенд більше не бере, прибираємо з кошика одним натисканням
  const removeUnavailable = () => {
    dispatch(itemsDeleted(failure.unavailable.map((item) => item.key)))
    setFailure(null)
  }

  const citySelect = (
    <div className={styles.city}>
      <CheckoutField
        label="Місто *"
        name="city"
        as="select"
        value={values.city || location?.city || ''}
      >
        {cities.map((name) => <option key={name} value={name}>{name}</option>)}
        <option value={OTHER_CITY}>Інше місто чи село…</option>
      </CheckoutField>
      {values.city === OTHER_CITY && (
        <CheckoutField label="Назва міста чи села *" name="cityOther" />
      )}
    </div>
  )

  if (placed) {
    return (
      <div className="container">
        <MenuIntro crumb="Замовлення прийнято" title="Ваше замовлення" />
        <OrderPlaced placed={placed} location={location} onDone={clearPlaced} />
      </div>
    )
  }

  return (
    <div className="container">
      <MenuIntro crumb="Кошик та оформлення" title="Ваше замовлення">
        <Link to="/menu" className={styles.back}>← Продовжити вибір</Link>
      </MenuIntro>

      {items.length === 0 ? (
        <div className={styles.empty}>
          <h2>Кошик поки порожній</h2>
          <p>Оберіть щось смачне в меню — і повертайтеся до оформлення.</p>
          <Link to="/menu" className="btn btn-primary">
            Перейти до меню <Icon name="arrow-right" size={16} />
          </Link>
        </div>
      ) : (
        <FormikProvider value={formik}>
          <form className={styles.layout} onSubmit={formik.handleSubmit} noValidate>
            <div>
              <div className={styles.head}>
                <h2>У кошику</h2>
                <p>{plural(count, ['страва', 'страви', 'страв'])}</p>
              </div>
              {pricesUpdated && (
                <p className={styles.warning} role="status">Ціни в кошику оновлено за чинним меню.</p>
              )}
              <ul className={styles.lines}>
                {items.map((item) => <CartLineItem key={item.key} item={item} details={lineDetails(item)} />)}
              </ul>

              <section className={styles.section}>
                <h2>Як з вами зв’язатися?</h2>
                <div className={styles.pair}>
                  <CheckoutField label="Ваше ім’я *" name="name" placeholder="Олена" autoComplete="name" maxLength={200} />
                  <CheckoutField label="Телефон *" name="phone" type="tel" placeholder="+380 __ ___ __ __" autoComplete="tel" maxLength={30} />
                </div>
              </section>

              <section className={styles.section}>
                <h2>Де вам буде смачно?</h2>

                {isOutside && (
                  <div className={styles.outside} role="status">
                    <h3>За цією адресою не доставляємо</h3>
                    <p>
                      {check.reason === 'not_configured'
                        ? 'Для цього закладу доставку ще не налаштовано.'
                        : 'Адреса поза зонами доставки.'}
                      {' '}Доступний тільки самовивіз — ваш кошик збережено.
                    </p>
                    <button type="button" className="btn btn-outline" onClick={changeAddress}>Змінити адресу</button>
                  </div>
                )}

                <div className={styles.toggle} role="group" aria-label="Спосіб отримання">
                  <button
                    type="button"
                    aria-pressed={isDelivery}
                    disabled={isOutside}
                    onClick={() => setFieldValue('fulfillment', 'delivery')}
                  >
                    <Icon name="bike" /> Доставка
                  </button>
                  <button
                    type="button"
                    aria-pressed={!isDelivery}
                    onClick={() => setFieldValue('fulfillment', 'pickup')}
                  >
                    <Icon name="shopping-bag" /> <span>Самовивіз<span className={styles.wideOnly}> із Provans</span></span>
                  </button>
                </div>

                {!isDelivery && (
                  <div className={styles.pickup}>
                    <h3>Самовивіз · Provans{location?.city && `, ${location.city}`}</h3>
                    <p>{location?.address ?? 'Адреса обраного закладу'}</p>
                    <p>Доставка не додається до вартості замовлення.</p>
                  </div>
                )}

                {isDelivery && (
                  <>
                    <div className={styles.address}>
                      {citySelect}
                      <CheckoutField label="Адреса доставки *" name="address" placeholder="Вулиця та номер будинку" autoComplete="street-address" maxLength={180} />
                    </div>
                    <div className={`${styles.pair} ${styles.short}`}>
                      <CheckoutField label="Квартира / офіс" name="flat" placeholder="Необов’язково" maxLength={50} />
                      <CheckoutField label="Під’їзд та поверх" name="entrance" placeholder="Необов’язково" maxLength={100} />
                    </div>

                    {(ADDRESS_HINTS[check?.reason] || hasFailed || isBelowMinimum) && (
                      <p className={styles.warning} role="alert">
                        {isBelowMinimum
                          ? `Мінімальна сума для доставки в цю зону — ${formatPrice(minimum)}. Додайте ще на ${formatPrice(minimum - subtotal)} або оберіть самовивіз.`
                          : ADDRESS_HINTS[check?.reason] ?? 'Не вдалося перевірити адресу. Спробуйте ще раз або оберіть самовивіз.'}
                      </p>
                    )}

                    <p className={styles.note}>
                      <Icon name="info" size={16} />
                      <span>
                        Доставка — у зелену, жовту та червону зони. Поза зонами доступний лише самовивіз. Тариф
                        визначається за адресою до оплати. <Link to="/delivery" target="_blank">Карта зон ↗</Link>
                      </span>
                    </p>
                  </>
                )}

                {isOutside && (
                  <>
                    <div className={styles.address}>
                      {citySelect}
                      <CheckoutField label="Перевірена адреса" name="address" readOnly />
                    </div>
                    <p className={styles.note}>
                      <Icon name="info" size={16} />
                      Для цієї адреси оформлення доступне тільки на самовивіз.
                    </p>
                  </>
                )}
              </section>

              <div className={`${styles.pair} ${styles.options}`}>
                <CheckoutField label="Бажаний час" name="time" as="select">
                  <option value="agree">Узгодити з закладом</option>
                </CheckoutField>
                <PaymentOptions />
              </div>

              <CheckoutField
                className={styles.comment}
                label="Коментар до замовлення"
                name="comment"
                as="textarea"
                placeholder="Побажання до страв, алергії або деталі для кур’єра"
                maxLength={900}
              />

              <label className={styles.cutlery}>
                <input type="checkbox" name="cutlery" checked={values.cutlery} onChange={formik.handleChange} />
                Потрібні прибори
              </label>
            </div>

            <div className={styles.side}>
              <OrderSummary
                lines={items.length}
                subtotal={subtotal}
                fulfillment={fulfillment}
                check={check}
                needsCheck={needsCheck}
                isChecking={checkState.isLoading}
                isBelowMinimum={isBelowMinimum}
                isSending={orderState.isLoading}
                error={failure}
                onRemoveUnavailable={removeUnavailable}
              />
            </div>
          </form>
        </FormikProvider>
      )}
    </div>
  )
}
