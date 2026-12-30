import { Field, Form, Formik } from 'formik'
import { useEffect, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import AdminChatMessage from '../../components/Admin/AdminChatMessage/AdminChatMessage'
import SettingsField from '../../components/Admin/SettingsField/SettingsField'
import Dialog from '../../components/Shared/Dialog/Dialog'
import Icon from '../../components/Shared/Icon/Icon'
import StatusBadge from '../../components/Shared/StatusBadge/StatusBadge'
import Switch from '../../components/Shared/Switch/Switch'
import TextInput from '../../components/Shared/TextInput/TextInput'
import UnsavedGuard from '../../components/Shared/UnsavedGuard/UnsavedGuard'
import { useGetAiSettingsQuery, useSaveAiSettingsMutation } from '../../features/ai/aiSettingsApi'
import { useGetMenuQuery } from '../../features/menu/menuApi'
import { useGetPromotionsQuery } from '../../features/promotions/promotionsApi'
import { formatHours, formatPrice, plural } from '../../utils/format'
import shared from './admin.module.css'
import styles from './AiWaiterPage.module.css'

const toValues = (s) => ({
  tone_of_voice: s.tone_of_voice ?? '',
  check_allergies: s.check_allergies,
  forward_allergies_to_human: s.forward_allergies_to_human,
  require_guest_confirmation: s.require_guest_confirmation,
  escalation_channel: s.escalation_channel ?? '',
  triggers: s.triggers.join('\n'),
})

const toBody = (v) => ({
  tone_of_voice: v.tone_of_voice.trim() || null,
  check_allergies: v.check_allergies,
  forward_allergies_to_human: v.forward_allergies_to_human,
  require_guest_confirmation: v.require_guest_confirmation,
  escalation_channel: v.escalation_channel.trim() || null,
  triggers: v.triggers.split('\n').map((t) => t.trim()).filter(Boolean),
})

function validate(v) {
  const triggers = toBody(v).triggers
  if (triggers.length > 50) return { triggers: 'Щонайбільше 50 рядків' }
  return triggers.some((t) => t.length > 255) ? { triggers: 'Рядок задовгий (до 255 символів)' } : {}
}

// Приклад складається з двох справжніх страв закладу, тож ціни в ньому завжди актуальні
function Preview({ dishes, values }) {
  const picked = dishes.filter((d) => d.is_available).slice(0, 2)
  const total = picked.reduce((sum, d) => sum + d.price, 0)

  return (
    <>
      <section className={styles.preview}>
        <header>
          <Icon name="sparkles" />
          <div>
            <h2>Приклад консультації</h2>
            <p>Не справжній діалог · без персональних даних</p>
          </div>
        </header>
        <div className={styles.chat}>
          <AdminChatMessage author="Гість" isGuest>Хочемо повечеряти удвох. Що порадите?</AdminChatMessage>
          {values.check_allergies && (
            <>
              <AdminChatMessage author="AI-офіціант">
                Чи є у вас алергії або інгредієнти, яких варто уникати?
              </AdminChatMessage>
              <AdminChatMessage author="Гість" isGuest>Алергій немає.</AdminChatMessage>
            </>
          )}
          {picked.length > 0 ? (
            <>
              <AdminChatMessage author="AI-офіціант">Раджу: {picked.map((d) => d.name).join(' та ')}.</AdminChatMessage>
              <dl className={styles.bill}>
                {picked.map((d) => (
                  <div key={d.id}><dt>{d.name} · 1 порція</dt><dd>{formatPrice(d.price)}</dd></div>
                ))}
                <div className={styles.total}><dt>За страви</dt><dd>{formatPrice(total)}</dd></div>
              </dl>
            </>
          ) : (
            <p className={styles.small}>У меню цього закладу немає доступних страв.</p>
          )}
        </div>
      </section>

      <section className={styles.card}>
        <h2>Перевірка правил</h2>
        <dl className={styles.facts}>
          <div><dt>Уточнення алергій</dt><dd>{values.check_allergies ? 'Є' : 'Вимкнено'}</dd></div>
          <div><dt>Питання про алергени людині</dt><dd>{values.forward_allergies_to_human ? 'Передає' : 'Ні'}</dd></div>
          <div><dt>Самостійне надсилання</dt><dd>{values.require_guest_confirmation ? 'Заборонено' : 'Дозволено'}</dd></div>
        </dl>
      </section>
    </>
  )
}

export default function AiWaiterPage() {
  const { venueId, locations } = useOutletContext()
  const [params, setParams] = useSearchParams()
  const selected = Number(params.get('venue')) || null
  const fallbackId = venueId ?? locations[0]?.id
  useEffect(() => {
    if (!selected && fallbackId) setParams({ venue: fallbackId }, { replace: true })
  }, [selected, fallbackId, setParams])

  const location = locations.find((l) => l.id === selected)
  const skip = { skip: !selected }
  const settings = useGetAiSettingsQuery(selected, skip)
  const { currentData: menu } = useGetMenuQuery(selected, skip)
  const { currentData: promotions = [] } = useGetPromotionsQuery(selected, skip)
  const [save] = useSaveAiSettingsMutation()
  const [error, setError] = useState(null)
  const [showContext, setShowContext] = useState(false)

  const dishes = menu?.categories.flatMap((c) => c.dishes) ?? []
  const soldOut = dishes.filter((d) => !d.is_available).map((d) => d.name)

  if (settings.isError) {
    return (
      <p className={shared.status}>
        {settings.error.status === 404
          ? 'На сервері ще немає API налаштувань AI. Оновіть і перезапустіть бекенд.'
          : 'Не вдалося завантажити налаштування.'}{' '}
        <button type="button" onClick={settings.refetch}>Повторити</button>
      </p>
    )
  }
  if (!settings.currentData || !location) return <p className={shared.status}>Завантаження…</p>

  const submit = async (values, { resetForm }) => {
    setError(null)
    const result = await save({ locationId: selected, ...toBody(values) })
    if (result.error) setError(result.error.data?.error?.message ?? 'Не вдалося зберегти')
    else {
      resetForm({ values })
    }
  }

  return (
    <Formik key={selected} initialValues={toValues(settings.currentData)} validate={validate} onSubmit={submit}>
      {({ values, dirty, isSubmitting }) => (
        <Form noValidate>
          <UnsavedGuard />
          <div className={shared.head}>
            <div>
              <h1>AI-офіціант</h1>
              <p>Знання закладу, правила консультації та приклад діалогу.</p>
            </div>
            <div className={shared.actions}>
              <StatusBadge tone={dirty ? 'warning' : 'neutral'}>{dirty ? 'Незбережені зміни' : 'Усі зміни збережено'}</StatusBadge>
              <button type="submit" className={`btn btn-primary ${shared.button}`} disabled={isSubmitting || !dirty}>
                Зберегти правила
              </button>
            </div>
          </div>

          <p className={`${shared.info} ${styles.banner}`}>
            <Icon name="info" size={16} />
            AI-офіціант ще не підключений до сайту: тут зберігаються правила, за якими він працюватиме.
          </p>
          {locations.length > 1 && (
            <div className={`${shared.chips} ${styles.venues}`}>
              {locations.map((l) => (
                <button key={l.id} type="button" className={shared.chip} aria-pressed={l.id === selected} onClick={() => setParams({ venue: l.id })}>
                  {l.name}{l.city && ` · ${l.city}`}
                </button>
              ))}
            </div>
          )}
          {error && <p className={styles.error} role="alert">{error}</p>}

          <div className={styles.layout}>
            <div className={styles.column}>
              <section className={styles.card}>
                <h2>Знання ресторану</h2>
                <div className={styles.row}>
                  <h3>Меню {location.name}</h3>
                  <StatusBadge tone="success">
                    {plural(dishes.length, ['страва', 'страви', 'страв'])} · {plural(promotions.length, ['набір', 'набори', 'наборів'])}
                  </StatusBadge>
                </div>
                <p className={styles.small}>
                  Враховувати ціни, склад, вагу та наявність з опублікованого меню.
                  {soldOut.length > 0 && ` Зараз не рекомендувати: ${soldOut.join(', ')}.`}
                </p>
                <dl className={`${styles.facts} ${styles.divided}`}>
                  <div><dt>Контакти</dt><dd>{location.phone ?? 'не вказано'}</dd></div>
                  <div><dt>Місто / години</dt><dd>{[location.city, formatHours(location)].filter(Boolean).join(' · ') || 'не вказано'}</dd></div>
                </dl>
                <TextInput
                  name="tone_of_voice"
                  label="Тон спілкування"
                  as="textarea"
                  rows={3}
                  maxLength={2000}
                  placeholder="Українською, тепло й лаконічно. Спершу уточнити смаки, кількість гостей і важливі обмеження."
                />
                <button type="button" className="btn btn-outline" onClick={() => setShowContext(true)}>
                  <Icon name="book-open" size={16} /> Переглянути контекст меню
                </button>
              </section>

              <section className={styles.card}>
                <h2>Безпека та підтвердження</h2>
                <Field as={Switch} type="checkbox" name="check_allergies" label="Уточнювати алергії" hint="Питати про алергії й небажані інгредієнти перед рекомендацією." />
                <Field as={Switch} type="checkbox" name="forward_allergies_to_human" label="Передавати питання про алергени людині" hint="За алергії, сумнівного складу або ризику перехресного контакту — перевірка на кухні." />
                <p className={styles.warning}>
                  <Icon name="warning" size={16} />
                  AI може помилятися. Не гарантувати відсутність алергенів або безпечність страви; остаточне уточнення — із закладом.
                </p>
                <Field as={Switch} type="checkbox" name="require_guest_confirmation" label="Підтвердження гостя перед надсиланням" hint="Показати кошик, спосіб отримання й суму. Без явного підтвердження не надсилати." />
              </section>

              <section className={styles.card}>
                <h2>Передача адміністратору</h2>
                <TextInput
                  name="triggers"
                  label="Коли потрібна людина"
                  as="textarea"
                  rows={5}
                  hint="Кожна ситуація з нового рядка."
                  placeholder={'Алергії\nНевідомий склад\nСкарга\nЗапит гостя'}
                />
                <div className={styles.pair}>
                  <TextInput name="escalation_channel" label="Канал зв’язку" maxLength={50} placeholder="Телефон закладу" />
                  <SettingsField title="Години відповіді">{formatHours(location) ?? 'Години роботи не вказані'}</SettingsField>
                </div>
              </section>
            </div>

            <div className={styles.column}>
              <Preview dishes={dishes} values={values} />
            </div>
          </div>

          {showContext && (
            <Dialog label="Контекст меню" onClose={() => setShowContext(false)} wide>
              <h2>Що знає офіціант про меню</h2>
              <div className={styles.context}>
                {menu?.categories.map((c) => (
                  <section key={c.id}>
                    <h3>{c.name}</h3>
                    <ul>
                      {c.dishes.map((d) => (
                        <li key={d.id}>
                          <strong>{d.name} · {formatPrice(d.price)}{!d.is_available && ' · немає'}</strong>
                          <span>{[d.description, d.weight && `${d.weight} г`, d.allergens.length > 0 && `алергени: ${d.allergens.map((a) => a.name).join(', ')}`].filter(Boolean).join(' · ')}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
              <button type="button" className="btn btn-outline" onClick={() => setShowContext(false)}>Закрити</button>
            </Dialog>
          )}
        </Form>
      )}
    </Formik>
  )
}
