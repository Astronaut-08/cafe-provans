import { createBrowserRouter } from 'react-router-dom'
import RequireAuth from '../features/auth/RequireAuth'
import AdminLayout from '../layouts/AdminLayout'
import PublicLayout from '../layouts/PublicLayout'
import ChangePasswordPage from '../pages/ChangePasswordPage'
import AdminHomePage from '../pages/admin/AdminHomePage'
import AdminMenuPage from '../pages/admin/MenuPage'
import OrdersPage from '../pages/admin/OrdersPage'
import SectionPage from '../pages/admin/SectionPage'
import CheckoutPage from '../pages/CheckoutPage'
import HomePage from '../pages/HomePage'
import LoginPage from '../pages/LoginPage'
import MenuPage from '../pages/MenuPage'
import NotFoundPage from '../pages/NotFoundPage'
import OffersPage from '../pages/OffersPage'

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'menu', element: <MenuPage /> },
      { path: 'offers', element: <OffersPage /> },
      { path: 'about', element: <h1>Про нас</h1> },
      { path: 'checkout', element: <CheckoutPage /> },
      { path: '*', element: <NotFoundPage />, handle: { notFound: true } },
    ],
  },
  // Вхід має власну шапку, без навігації сайту
  { path: 'login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [{ path: 'change-password', element: <ChangePasswordPage /> }],
  },
  {
    path: 'admin',
    element: <RequireAuth />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <AdminHomePage /> },
          { path: 'orders', element: <OrdersPage /> },
          {
            element: <RequireAuth roles={['waiter']} />,
            children: [
              { path: 'menu', element: <AdminMenuPage /> },
            ],
          },
          {
            element: <RequireAuth roles={['admin']} />,
            children: [
              {
                path: 'offers',
                element: <SectionPage title="Пропозиції" text="Редагування акцій і наборів ще не готове: спершу потрібні ендпоінти на бекенді." />,
              },
              {
                path: 'ai',
                element: <SectionPage title="AI-офіціант" text="AI-офіціант ще не підключений." />,
              },
              {
                path: 'settings',
                element: (
                  <SectionPage
                    title="Налаштування"
                    text="Налаштування закладу й доставки ще в роботі."
                    link={{ to: '/admin/users', label: 'Персонал' }}
                  />
                ),
              },
              { path: 'users', element: <SectionPage title="Персонал" text="Сторінка керування працівниками ще в роботі." /> },
            ],
          },
        ],
      },
    ],
  },
])
