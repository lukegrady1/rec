import { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Sidebar } from './Sidebar'
import { Bell, Settings, LogOut } from 'lucide-react'

interface AdminLayoutProps {
  children: ReactNode
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen bg-neutral-50 dark:bg-neutral-950">
      <Sidebar />

      <div className="flex flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 border-b bg-white/80 backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/70">
          <div className="flex h-16 items-center justify-between px-4 lg:px-8">
            <div className="flex-1 lg:ml-0 ml-12">
              <h1 className="text-lg font-semibold lg:text-xl">
                Recreation Admin
              </h1>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                Welcome back, {user?.email}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                className="rounded-lg border border-neutral-200 p-2 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-800 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
              </button>
              <button
                className="rounded-lg border border-neutral-200 p-2 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-800 transition-colors"
                aria-label="Settings"
              >
                <Settings className="h-5 w-5" />
              </button>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-sm font-medium hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-800 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
