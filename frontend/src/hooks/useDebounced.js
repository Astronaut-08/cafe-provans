import { useEffect, useState } from 'react'

// Значення, що «наздоганяє» оригінал після паузи: щоб не слати запит на кожну літеру
export function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
