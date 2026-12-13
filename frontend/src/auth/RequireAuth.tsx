import { Navigate, Outlet } from 'react-router'
import { useAuth } from './AuthContext'

type RequireAuthProps = {
  role?: 'ADMIN'
}

export function RequireAuth({ role }: RequireAuthProps) {
  const { user, isAdmin } = useAuth()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (role === 'ADMIN' && !isAdmin) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
