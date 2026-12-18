import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/authTypes.ts'

export function RoleDashboardRedirect() {
  const { profile } = useAuth()

  if (!profile) return <Navigate to="/login" replace />

  switch (profile.role) {
    case 'super_admin':
    case 'institution_admin':
      return <Navigate to="/dashboard/admin" replace />
    case 'teacher':
      return <Navigate to="/dashboard/teacher" replace />
    case 'student':
      return <Navigate to="/dashboard/student" replace />
    default:
      return <Navigate to="/" replace />
  }
}
