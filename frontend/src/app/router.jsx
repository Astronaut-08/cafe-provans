import { createBrowserRouter } from 'react-router-dom'
import RequireAuth from '../features/auth/RequireAuth'
import AdminLayout from '../layouts/AdminLayout'
import PublicLayout from '../layouts/PublicLayout'
import AboutPage from '../pages/AboutPage'
import ChangePasswordPage from '../pages/ChangePasswordPage'
import AdminHomePage from '../pages/admin/AdminHomePage'
import AiWaiterPage from '../pages/admin/AiWaiterPage'
import CategoriesPage from '../pages/admin/CategoriesPage'
import OffersAdminPage from '../pages/admin/OffersAdminPage'
import AdminMenuPage from '../pages/admin/MenuPage'
import NewOrderPage from '../pages/admin/NewOrderPage'
import OrdersRoute from '../pages/admin/OrdersRoute'
import SettingsPage from '../pages/admin/SettingsPage'
import UsersPage from '../pages/admin/UsersPage'
import CheckoutPage from '../pages/CheckoutPage'
import DeliveryPage from '../pages/DeliveryPage'
import ForgotPasswordPage from '../pages/ForgotPasswordPage'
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
      { path: 'about', element: <AboutPage /> },
      { path: 'delivery', element: <DeliveryPage /> },
      { path: 'checkout', element: <CheckoutPage /> },
      { path: '*', element: <NotFoundPage />, handle: { notFound: true } },
    ],
  },
  // Вхід має власну шапку, без навігації сайту
  { path: 'login', element: <LoginPage /> },
  { path: 'forgot-password', element: <ForgotPasswordPage /> },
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
          { path: 'orders', element: <OrdersRoute /> },
          {
            element: <RequireAuth roles={['waiter']} />,
            children: [
              { path: 'menu', element: <AdminMenuPage /> },
              { path: 'orders/new', element: <NewOrderPage /> },
            ],
          },
          {
            element: <RequireAuth roles={['admin']} />,
            children: [
              { path: 'menu/categories', element: <CategoriesPage /> },
              { path: 'offers', element: <OffersAdminPage /> },
              { path: 'ai', element: <AiWaiterPage /> },
              { path: 'settings', element: <SettingsPage /> },
              { path: 'users', element: <UsersPage /> },
            ],
          },
        ],
      },
    ],
  },
])
