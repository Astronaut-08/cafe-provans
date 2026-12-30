import { useCallback } from 'react'

// Прев'ю вибраного файлу: тимчасова адреса живе, поки картинка на екрані
export default function FilePreview({ file, alt }) {
  const attach = useCallback((img) => {
    const url = URL.createObjectURL(file)
    img.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  return <img ref={attach} alt={alt} />
}
