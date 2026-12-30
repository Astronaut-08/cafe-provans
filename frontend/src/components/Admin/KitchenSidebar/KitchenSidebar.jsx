import AdminSidebar from '../AdminSidebar/AdminSidebar'

const ITEMS = [{ to: '/admin/orders', label: 'Черга кухні', icon: 'clipboard', roles: ['chef'] }]

// Бічна панель кухаря: той самий каркас, але лише черга
export default function KitchenSidebar(props) {
  return <AdminSidebar {...props} items={ITEMS} subtitle="Робоче місце" />
}
