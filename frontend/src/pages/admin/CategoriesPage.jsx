import { Form, Formik } from 'formik'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AddCategoryDialog, DeleteCategoryDialog } from '../../components/Admin/CategoryDialogs/CategoryDialogs'
import Icon from '../../components/Shared/Icon/Icon'
import TextInput from '../../components/Shared/TextInput/TextInput'
import UnsavedGuard from '../../components/Shared/UnsavedGuard/UnsavedGuard'
import { useReorderCategoriesMutation, useUpdateCategoryMutation } from '../../features/categories/categoriesApi'
import { categoryNameError } from '../../features/categories/validation'
import { useGetCategoriesQuery, useGetDishesQuery } from '../../features/dishes/dishesApi'
import { plural } from '../../utils/format'
import shared from './admin.module.css'
import styles from './CategoriesPage.module.css'

const dishesLabel = (count) => plural(count, ['страва', 'страви', 'страв'])

function CategoryPanel({ category, categories, count, onDelete }) {
  const [updateCategory, { error, isSuccess }] = useUpdateCategoryMutation()

  async function handleSubmit({ name }, { resetForm }) {
    if (name.trim() === category.name) return resetForm()
    const result = await updateCategory({ id: category.id, name: name.trim() })
    if (result.data) resetForm({ values: { name: result.data.name } })
  }

  function validate({ name }) {
    const message = categoryNameError(name, categories, category.id)
    return message ? { name: message } : {}
  }

  return (
    <>
      <h2>Редагування категорії</h2>
      <p className={styles.count}>{dishesLabel(count)} в категорії</p>
      <Formik initialValues={{ name: category.name }} validate={validate} onSubmit={handleSubmit}>
        {({ isSubmitting, dirty }) => (
          <Form className={styles.form} noValidate>
            <UnsavedGuard />
            <TextInput name="name" label="Назва категорії" maxLength={100} autoComplete="off" />
            {error && <p className={styles.error} role="alert">{error.data?.error?.message ?? 'Не вдалося зберегти'}</p>}
            <div className={styles.buttons}>
              <button type="submit" className={`btn btn-primary ${styles.button}`} disabled={isSubmitting}>Зберегти зміни</button>
              <button type="reset" className={`btn btn-outline ${styles.button}`}>Скасувати</button>
            </div>
            <p className={styles.saved} role="status">{isSuccess && !dirty ? 'Зміни збережено.' : ''}</p>
          </Form>
        )}
      </Formik>

      {count > 0 ? (
        <div className={styles.blocked}>
          <strong>Не можна видалити категорію зі стравами</strong>
          <p>Спочатку перенесіть її страви до іншої категорії. Видалення доступне лише для порожніх категорій.</p>
        </div>
      ) : (
        <div className={styles.emptyNote}>
          <p>Категорія порожня, тому її можна видалити.</p>
          <button type="button" className={styles.remove} onClick={onDelete}>Видалити категорію</button>
        </div>
      )}
    </>
  )
}

export default function CategoriesPage() {
  const categoriesQuery = useGetCategoriesQuery()
  const dishesQuery = useGetDishesQuery()
  const categories = categoriesQuery.data
  const dishes = dishesQuery.data
  const ready = categories && dishes

  const [reorder, { isLoading: isReordering, isError: reorderFailed }] = useReorderCategoriesMutation()
  const [isAdding, setAdding] = useState(false)
  const [removingId, setRemovingId] = useState(null)
  const [params, setParams] = useSearchParams()
  const panel = useRef(null)

  const selected = categories?.find((c) => String(c.id) === params.get('category')) ?? categories?.[0]
  const removing = categories?.find((c) => c.id === removingId)
  const countOf = (id) => dishes.filter((d) => d.category_id === id).length

  const select = (id) => setParams({ category: id }, { replace: true, preventScrollReset: true })

  // Закріплюємо вибір в адресі: інакше після зміни порядку панель перескочила б на нову першу категорію
  const firstId = categories?.[0]?.id
  const hasParam = params.has('category')
  useEffect(() => {
    if (!hasParam && firstId) setParams({ category: firstId }, { replace: true, preventScrollReset: true })
  }, [hasParam, firstId, setParams])

  const edit = (id) => {
    select(id)
    if (window.matchMedia('(max-width: 1200px)').matches) {
      setTimeout(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50)
    }
  }

  // Поки порядок зберігається і список перечитується, нові натискання рахували б зі старого порядку
  const isBusy = isReordering || categoriesQuery.isFetching

  function move(index, step) {
    if (isBusy) return
    const next = [...categories]
    ;[next[index], next[index + step]] = [next[index + step], next[index]]
    // Нумеруємо заново: у початкових даних sort_order буває однаковий, і простий обмін нічого б не змінив
    reorder(next.flatMap((c, i) => (c.sort_order === i + 1 ? [] : [{ id: c.id, sort_order: i + 1 }])))
  }

  return (
    <>
      <nav className={styles.crumbs} aria-label="Навігаційний ланцюжок">
        <Link to="/admin/menu">Меню</Link>
        <span aria-hidden="true">›</span>
        <span>Категорії</span>
      </nav>

      <div className={`${shared.head} ${styles.head}`}>
        <div>
          <h1>Категорії меню</h1>
          {ready && <p>{plural(categories.length, ['категорія', 'категорії', 'категорій'])} · {dishesLabel(dishes.length)}</p>}
        </div>
        <button type="button" className={`btn btn-primary ${styles.button}`} disabled={!ready} onClick={() => setAdding(true)}>
          <Icon name="plus" size={16} /> Додати категорію
        </button>
      </div>

      {!ready && (
        categoriesQuery.isError || dishesQuery.isError ? (
          <p className={shared.status}>
            Не вдалося завантажити категорії.{' '}
            <button type="button" onClick={() => { categoriesQuery.refetch(); dishesQuery.refetch() }}>Повторити</button>
          </p>
        ) : <p className={shared.status}>Завантаження…</p>
      )}

      {ready && (
        <div className={styles.layout}>
          <section>
            <h2 className={styles.subtitle}>Категорії на сайті</h2>
            <p className={styles.hint}>Стрілками змінюйте порядок категорій у меню.</p>
            {reorderFailed && <p className={styles.error} role="alert">Не вдалося зберегти порядок. Спробуйте ще раз.</p>}

            {categories.length === 0 ? (
              <p className={shared.status}>Категорій ще немає. Додайте першу.</p>
            ) : (
              <div className={styles.table}>
                <div className={styles.columns} aria-hidden="true">
                  <span>Порядок</span>
                  <span>Категорія</span>
                  <span>Страв</span>
                  <span>Дії</span>
                </div>
                <ol aria-busy={isBusy}>
                  {categories.map((category, index) => {
                    const count = countOf(category.id)
                    return (
                      <li key={category.id} aria-label={category.name} className={category.id === selected.id ? styles.selected : undefined}>
                        <div className={styles.order}>
                          <span>{String(index + 1).padStart(2, '0')}</span>
                          <button type="button" aria-label={`Підняти «${category.name}»`} disabled={index === 0} onClick={() => move(index, -1)}>
                            <Icon name="arrow-up" size={16} />
                          </button>
                          <button type="button" aria-label={`Опустити «${category.name}»`} disabled={index === categories.length - 1} onClick={() => move(index, 1)}>
                            <Icon name="arrow-down" size={16} />
                          </button>
                        </div>
                        <strong className={styles.name}>{category.name}</strong>
                        <span className={styles.number}>
                          <span aria-hidden="true">{count}</span>
                          <span className={styles.numberFull}>{dishesLabel(count)}</span>
                        </span>
                        <div className={styles.actions}>
                          <button type="button" className={styles.edit} onClick={() => edit(category.id)}>Редагувати</button>
                          {count === 0 && (
                            <button type="button" className={styles.remove} onClick={() => setRemovingId(category.id)}>Видалити</button>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </div>
            )}
          </section>

          {selected && (
            <section ref={panel} className={styles.panel}>
              <CategoryPanel
                key={selected.id}
                category={selected}
                categories={categories}
                count={countOf(selected.id)}
                onDelete={() => setRemovingId(selected.id)}
              />
            </section>
          )}
        </div>
      )}

      {isAdding && (
        <AddCategoryDialog
          categories={categories}
          onClose={() => setAdding(false)}
          onCreated={(category) => {
            setAdding(false)
            select(category.id)
          }}
        />
      )}
      {removing && <DeleteCategoryDialog category={removing} count={countOf(removing.id)} onClose={() => setRemovingId(null)} />}
    </>
  )
}
