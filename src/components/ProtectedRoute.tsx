import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/authTypes.ts'

export function ProtectedRoute({
  allowedRoles,
}: {
  allowedRoles: ('super_admin' | 'institution_admin' | 'teacher' | 'student')[]
}) {
  const { isAuthenticated, profile, loading } = useAuth()

  if (loading) {
    return <div>Loading...</div>
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (profile && !allowedRoles.includes(profile.role)) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
