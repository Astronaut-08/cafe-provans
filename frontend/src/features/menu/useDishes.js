import { useMemo } from 'react'
import { useSelectedLocation } from '../location/useSelectedLocation'
import { useGetMenuQuery } from './menuApi'

// Меню обраного закладу: категорії та всі страви одним списком
export function useDishes() {
  const { location, isLoading: locationLoading, isError: locationError } = useSelectedLocation()
  const query = useGetMenuQuery(location?.id, { skip: !location })

  // currentData: щоб після зміни міста не показувати меню попереднього
  const categories = query.currentData?.categories
  const dishes = useMemo(() => categories?.flatMap((c) => c.dishes) ?? [], [categories])

  return {
    categories: categories ?? [],
    dishes,
    isLoading: locationLoading || (query.isFetching && !categories),
    isError: locationError || query.isError,
    refetch: query.refetch,
  }
}
