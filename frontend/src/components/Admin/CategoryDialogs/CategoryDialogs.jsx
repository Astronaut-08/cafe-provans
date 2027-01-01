import { Form, Formik } from 'formik'
import { useCreateCategoryMutation, useDeleteCategoryMutation } from '../../../features/categories/categoriesApi'
import { categoryNameError } from '../../../features/categories/validation'
import { plural } from '../../../utils/format'
import Dialog from '../../Shared/Dialog/Dialog'
import TextInput from '../../Shared/TextInput/TextInput'
import styles from './CategoryDialogs.module.css'

const errorText = (error) => error.data?.error?.message ?? 'Не вдалося зберегти. Спробуйте ще раз.'

export function AddCategoryDialog({ categories, onCreated, onClose }) {
  const [createCategory, { error }] = useCreateCategoryMutation()

  async function handleSubmit({ name }) {
    const last = Math.max(0, ...categories.map((c) => c.sort_order))
    const result = await createCategory({ name: name.trim(), sort_order: last + 1 })
    if (result.data) onCreated(result.data)
  }

  function validate({ name }) {
    const message = categoryNameError(name, categories)
    return message ? { name: message } : {}
  }

  return (
    <Dialog label="Додати категорію" onClose={onClose}>
      <h2>Додати категорію</h2>
      <p className={styles.lead}>Вкажіть назву, яку клієнти бачитимуть у меню.</p>
      <Formik initialValues={{ name: '' }} validate={validate} onSubmit={handleSubmit}>
        {({ isSubmitting }) => (
          <Form className={styles.form} noValidate>
            <TextInput
              name="name"
              label="Назва категорії"
              placeholder="Наприклад, Гарніри"
              hint="Нова категорія з’явиться в кінці списку."
              maxLength={100}
              autoComplete="off"
            />
            {error && <p className={styles.error} role="alert">{errorText(error)}</p>}
            <div className={styles.actions}>
              <button type="button" className={`btn btn-outline ${styles.button}`} onClick={onClose}>Скасувати</button>
              <button type="submit" className={`btn btn-primary ${styles.button}`} disabled={isSubmitting}>Створити категорію</button>
            </div>
          </Form>
        )}
      </Formik>
    </Dialog>
  )
}

export function DeleteCategoryDialog({ category, count, onClose }) {
  const [deleteCategory, { error, isLoading }] = useDeleteCategoryMutation()

  async function handleDelete() {
    const result = await deleteCategory(category.id)
    if (!result.error) onClose()
  }

  return (
    <Dialog label="Видалення категорії" onClose={onClose}>
      <h2>Видалити категорію «{category.name}»?</h2>
      <p className={styles.lead}>
        У цій категорії немає страв. Після видалення вона зникне зі списку категорій меню.
      </p>
      <p className={styles.summary}>
        <strong>{category.name}</strong>
        <span>{plural(count, ['страва', 'страви', 'страв'])}</span>
      </p>
      {error && <p className={styles.error} role="alert">{errorText(error)}</p>}
      <div className={styles.actions}>
        <button type="button" className={`btn btn-outline ${styles.button}`} onClick={onClose}>Скасувати</button>
        <button type="button" className={`btn ${styles.button} ${styles.danger}`} disabled={isLoading} onClick={handleDelete}>
          Видалити категорію
        </button>
      </div>
    </Dialog>
  )
}
