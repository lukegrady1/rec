import { ReactNode } from 'react'
import { UnifiedSidebar } from '@/components/UnifiedSidebar'
import { useAuth } from '@/hooks/useAuth'

export function AppLayout({ children }: { children: ReactNode }) {
  const { isSignedIn, user, isLoading } = useAuth()

  const handleLogout = async () => {
    try {
      // Clear access token
      localStorage.removeItem('access_token')

      // Call backend logout to clear refresh token cookie
      await fetch('http://localhost:8080/api/v1/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
    } catch (error) {
      console.error('Logout failed:', error)
    } finally {
      // Redirect to home
      window.location.href = '/'
    }
  }

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-neutral-950">
      {/* Prevent flicker by reserving sidebar width during loading */}
      {isLoading ? (
        <aside className="hidden w-64 shrink-0 md:block border-r dark:border-neutral-800">
          <div className="h-screen animate-pulse bg-white/60 dark:bg-neutral-900/60" />
        </aside>
      ) : (
        <UnifiedSidebar
          isSignedIn={isSignedIn}
          isSuperAdmin={!!user?.is_superadmin}
          onLogout={handleLogout}
        />
      )}

      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  )
}
