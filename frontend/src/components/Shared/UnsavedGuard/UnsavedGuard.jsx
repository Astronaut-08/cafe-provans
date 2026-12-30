import { useFormikContext } from 'formik'
import { useCallback, useEffect } from 'react'
import { useBlocker } from 'react-router-dom'

// Питає перед тим, як незбережені зміни форми Formik пропадуть.
// skip: ref, який форма вмикає перед власним переходом після збереження
export default function UnsavedGuard({ skip }) {
  const { dirty } = useFormikContext()
  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }) =>
        dirty && !skip?.current &&
        currentLocation.pathname + currentLocation.search !== nextLocation.pathname + nextLocation.search,
      [dirty, skip],
    ),
  )

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm('Є незбережені зміни. Відкинути їх?')) blocker.proceed()
    else blocker.reset()
  }, [blocker])

  useEffect(() => {
    if (!dirty) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  return null
}
