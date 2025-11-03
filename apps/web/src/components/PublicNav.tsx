import { Link, useLocation } from 'react-router-dom'
import { Calendar, Home, MapPin, Users, LogIn, UserPlus } from 'lucide-react'

interface PublicNavProps {
  orgSlug?: string
}

export function PublicNav({ orgSlug = 'demo-org' }: PublicNavProps) {
  const location = useLocation()

  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path)
  }

  const navItems = [
    {
      name: 'Home',
      path: '/',
      icon: Home,
    },
    {
      name: 'Programs',
      path: `/${orgSlug}/programs`,
      icon: Calendar,
    },
    {
      name: 'Facilities',
      path: '/facilities',
      icon: MapPin,
      comingSoon: true,
    },
  ]

  const authItems = [
    {
      name: 'Sign In',
      path: '/login',
      icon: LogIn,
    },
    {
      name: 'Sign Up',
      path: '/register',
      icon: UserPlus,
    },
  ]

  return (
    <aside className="w-64 bg-white dark:bg-neutral-900 border-r border-gray-200 dark:border-neutral-800 flex-shrink-0 hidden lg:flex lg:flex-col">
      {/* Branding */}
      <div className="p-6 border-b border-gray-200 dark:border-neutral-800">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg group-hover:shadow-lg transition-shadow">
            <Calendar className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="font-bold text-gray-900 dark:text-white">Recreation</h2>
            <p className="text-xs text-gray-500 dark:text-neutral-400">Department</p>
          </div>
        </Link>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <div className="mb-4">
          <p className="px-4 text-xs font-semibold text-gray-500 dark:text-neutral-400 uppercase tracking-wider mb-2">
            Explore
          </p>
          {navItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.path)

            return (
              <Link
                key={item.path}
                to={item.comingSoon ? '#' : item.path}
                className={`flex items-center px-4 py-3 rounded-lg transition-colors relative ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 font-medium'
                    : 'text-gray-700 dark:text-neutral-300 hover:bg-gray-50 dark:hover:bg-neutral-800'
                } ${item.comingSoon ? 'opacity-50 cursor-not-allowed' : ''}`}
                onClick={(e) => item.comingSoon && e.preventDefault()}
              >
                <Icon className="h-5 w-5 mr-3" />
                <span>{item.name}</span>
                {item.comingSoon && (
                  <span className="ml-auto text-xs bg-gray-200 dark:bg-neutral-700 text-gray-600 dark:text-neutral-400 px-2 py-0.5 rounded">
                    Soon
                  </span>
                )}
              </Link>
            )
          })}
        </div>

        {/* Auth Section */}
        <div className="pt-4 border-t border-gray-200 dark:border-neutral-800">
          <p className="px-4 text-xs font-semibold text-gray-500 dark:text-neutral-400 uppercase tracking-wider mb-2">
            Account
          </p>
          {authItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.path)

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center px-4 py-3 rounded-lg transition-colors ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 font-medium'
                    : 'text-gray-700 dark:text-neutral-300 hover:bg-gray-50 dark:hover:bg-neutral-800'
                }`}
              >
                <Icon className="h-5 w-5 mr-3" />
                <span>{item.name}</span>
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 dark:border-neutral-800">
        <div className="px-4 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg">
          <p className="text-sm font-medium text-gray-900 dark:text-white mb-1">
            Already have an account?
          </p>
          <Link
            to="/login"
            className="inline-flex items-center text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium"
          >
            Sign in to your portal
            <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </aside>
  )
}
