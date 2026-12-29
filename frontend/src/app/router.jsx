import { createBrowserRouter, Navigate } from 'react-router-dom'
import RequireAuth from '../features/auth/RequireAuth'
import AdminLayout from '../layouts/AdminLayout'
import PublicLayout from '../layouts/PublicLayout'
import ChangePasswordPage from '../pages/ChangePasswordPage'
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
      { path: 'login', element: <LoginPage /> },
      { path: '*', element: <NotFoundPage />, handle: { notFound: true } },
    ],
  },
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
          { index: true, element: <Navigate to="orders" replace /> },
          { path: 'orders', element: <h1>Замовлення</h1> },
          {
            element: <RequireAuth roles={['waiter']} />,
            children: [{ path: 'menu', element: <h1>Наявність страв</h1> }],
          },
          {
            element: <RequireAuth roles={['admin']} />,
            children: [{ path: 'users', element: <h1>Персонал</h1> }],
          },
        ],
      },
    ],
  },
])
