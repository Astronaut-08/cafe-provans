import { useDispatch, useSelector } from 'react-redux'
import { locationSelected } from '../features/location/locationSlice'
import { useGetLocationsQuery, useGetMenuQuery } from '../features/menu/menuApi'

export default function MenuPage() {
  const dispatch = useDispatch()
  const selectedId = useSelector((state) => state.location.selectedId)
  const { data: locations = [] } = useGetLocationsQuery()

  // Збережений заклад міг зникнути: тоді беремо перший
  const locationId = locations.find((l) => l.id === selectedId)?.id ?? locations[0]?.id
  const { data: menu, isError } = useGetMenuQuery(locationId, { skip: !locationId })

  return (
    <>
      <select value={locationId ?? ''} onChange={(e) => dispatch(locationSelected(Number(e.target.value)))}>
        {locations.map((l) => (
          <option key={l.id} value={l.id}>{l.city ?? l.name}</option>
        ))}
      </select>
      {isError && <p>Не вдалося завантажити меню.</p>}
      {menu?.categories.map((category) => (
        <section key={category.id}>
          <h2>{category.name}</h2>
          <ul>
            {category.dishes.map((dish) => (
              <li key={dish.id}>{dish.name}: {dish.price} грн</li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
