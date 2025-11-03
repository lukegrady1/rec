import { Home, CalendarDays, Users, Map, LogIn, LogOut, UserCircle, LayoutGrid } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

type Item = {
  label: string
  href: string
  icon: any
}

type Props = {
  isSignedIn: boolean
  isSuperAdmin?: boolean
  onLogout?: () => void
}

const publicItems: Item[] = [
  { label: 'Home', href: '/', icon: Home },
  { label: 'Programs', href: '/programs', icon: LayoutGrid },
  { label: 'Events', href: '/events', icon: CalendarDays },
  { label: 'Facilities', href: '/rentals', icon: Map },
]

const signedInItems: Item[] = [
  { label: 'My Portal', href: '/portal', icon: Home },
  { label: 'Programs', href: '/programs', icon: LayoutGrid },
  { label: 'Events', href: '/events', icon: CalendarDays },
  { label: 'Facilities', href: '/rentals', icon: Map },
  { label: 'Family', href: '/family', icon: Users },
  { label: 'Account', href: '/account', icon: UserCircle },
]

export function UnifiedSidebar({ isSignedIn, isSuperAdmin, onLogout }: Props) {
  const location = useLocation()
  const items = isSignedIn ? signedInItems : publicItems

  const isActive = (href: string) => {
    if (href === '/') {
      return location.pathname === '/'
    }
    return location.pathname.startsWith(href)
  }

  return (
    <nav className="sticky top-0 h-screen w-64 shrink-0 border-r bg-white p-3 dark:bg-neutral-900 dark:border-neutral-800 hidden md:block">
      <div className="mb-3 px-2 text-sm font-semibold tracking-tight text-neutral-700 dark:text-neutral-300">
        {isSignedIn ? 'Welcome' : 'Explore'}
      </div>

      <ul className="space-y-1">
        {items.map(({ label, href, icon: Icon }) => (
          <li key={href}>
            <Link
              to={href}
              className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors ${
                isActive(href)
                  ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400'
                  : 'hover:bg-neutral-50 dark:hover:bg-neutral-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          </li>
        ))}

        {!isSignedIn ? (
          <li className="pt-2">
            <Link
              to="/login"
              className="flex items-center gap-2 rounded-xl border px-3 py-2 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
            >
              <LogIn className="h-4 w-4" /> Sign in
            </Link>
          </li>
        ) : (
          <li className="pt-2">
            <button
              onClick={onLogout}
              className="flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </li>
        )}

        {isSignedIn && isSuperAdmin && (
          <li className="pt-2">
            <Link
              to="/admin/dashboard"
              className="flex items-center gap-2 rounded-xl border px-3 py-2 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
            >
              <Users className="h-4 w-4" /> Admin Dashboard
            </Link>
          </li>
        )}
      </ul>
    </nav>
  )
}
