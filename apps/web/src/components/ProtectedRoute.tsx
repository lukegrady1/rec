import { Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

interface ProtectedRouteProps {
  children: JSX.Element
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50 dark:bg-neutral-950">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-neutral-200 border-t-blue-600 dark:border-neutral-800 dark:border-t-blue-500"></div>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">Loading...</p>
        </div>
      </div>
    )
  }

  // Not authenticated → redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />
  }

  // Authenticated but not superadmin or staff/admin role → redirect to public site
  const isAdmin = user?.is_superadmin || user?.memberships.some(m => m.role === 'ADMIN' || m.role === 'STAFF')
  if (!isAdmin) {
    return <Navigate to="/" replace />
  }

  // Authenticated and authorized → show protected content
  return children
}
