import { useSelector } from 'react-redux'
import { useGetLocationsQuery } from '../menu/menuApi'

export function useSelectedLocation() {
  const selectedId = useSelector((state) => state.location.selectedId)
  const { data: locations = [], isLoading, isError } = useGetLocationsQuery()

  // Якщо нічого не обрано або заклад зник, беремо перший
  const location = locations.find((l) => l.id === selectedId) ?? locations[0]

  return { location, locations, isLoading, isError }
}