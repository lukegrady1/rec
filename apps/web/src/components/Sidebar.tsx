import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Calendar,
  Users,
  MapPin,
  FileText,
  Settings,
  BarChart3,
  MessageSquare,
  Menu,
  X,
  LayoutDashboard,
  UserCheck,
  ChevronLeft,
  UsersRound,
  CalendarDays,
} from 'lucide-react'

interface SidebarProps {
  orgSlug?: string
}

export function Sidebar({ orgSlug = 'demo-org' }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(true)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const location = useLocation()

  const navItems = [
    {
      label: 'Dashboard',
      icon: LayoutDashboard,
      path: '/admin/dashboard',
    },
    {
      label: 'Programs',
      icon: Calendar,
      path: '/admin/programs',
    },
    {
      label: 'Registrations',
      icon: UserCheck,
      path: '/admin/registrations',
    },
    {
      label: 'Events',
      icon: CalendarDays,
      path: '/admin/events',
    },
    {
      label: 'Family',
      icon: UsersRound,
      path: '/admin/family',
    },
    {
      label: 'Participants',
      icon: Users,
      path: '/admin/participants',
    },
    {
      label: 'Facilities',
      icon: MapPin,
      path: '/admin/facilities',
    },
    {
      label: 'Reports',
      icon: BarChart3,
      path: '/admin/reports',
    },
    {
      label: 'Announcements',
      icon: MessageSquare,
      path: '/admin/announcements',
    },
    {
      label: 'Settings',
      icon: Settings,
      path: '/admin/settings',
    },
  ]

  const isActive = (path: string) => location.pathname === path

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="fixed left-4 top-4 z-50 rounded-lg border border-neutral-200 bg-white p-2 shadow-lg lg:hidden dark:border-neutral-800 dark:bg-neutral-900"
        aria-label="Toggle menu"
      >
        {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed left-0 top-0 z-40 h-screen border-r bg-white transition-all duration-300 dark:border-neutral-800 dark:bg-neutral-900
          ${isOpen ? 'w-64' : 'w-20'}
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Header */}
        <div className="flex h-16 items-center justify-between border-b px-4 dark:border-neutral-800">
          {isOpen && (
            <Link to="/" className="flex items-center gap-2 font-semibold">
              <Calendar className="h-6 w-6 text-blue-600" />
              <span className="text-lg">RecAdmin</span>
            </Link>
          )}
          {!isOpen && (
            <Link to="/" className="flex items-center justify-center">
              <Calendar className="h-6 w-6 text-blue-600" />
            </Link>
          )}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="hidden rounded-lg p-1.5 hover:bg-neutral-100 lg:block dark:hover:bg-neutral-800"
            aria-label={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            <ChevronLeft
              className={`h-5 w-5 transition-transform ${!isOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.path)

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileOpen(false)}
                className={`
                  group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all
                  ${
                    active
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-md'
                      : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
                  }
                  ${!isOpen && 'justify-center'}
                `}
                title={!isOpen ? item.label : undefined}
              >
                <Icon className={`h-5 w-5 flex-shrink-0 ${active ? '' : 'text-neutral-500 group-hover:text-neutral-700 dark:text-neutral-400 dark:group-hover:text-neutral-300'}`} />
                {isOpen && <span>{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="border-t p-4 dark:border-neutral-800">
          <Link
            to="/"
            className={`
              flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800
              ${!isOpen && 'justify-center'}
            `}
            title={!isOpen ? 'View Public Site' : undefined}
          >
            <FileText className="h-5 w-5 flex-shrink-0" />
            {isOpen && <span>Public Site</span>}
          </Link>
        </div>
      </aside>

      {/* Spacer for desktop */}
      <div className={`hidden lg:block ${isOpen ? 'w-64' : 'w-20'} flex-shrink-0 transition-all duration-300`} />
    </>
  )
}
