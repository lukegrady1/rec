import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AdminLayout } from '@/components/AdminLayout'
import {
  Calendar,
  Users,
  DollarSign,
  TrendingUp,
  MapPin,
  UserCheck,
} from 'lucide-react'

interface DashboardStats {
  activePrograms: number
  totalRegistrations: number
  monthlyRevenue: number
  upcomingEvents: number
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    activePrograms: 0,
    totalRegistrations: 0,
    monthlyRevenue: 0,
    upcomingEvents: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // TODO: Fetch real stats from API
    // Simulating API call
    setTimeout(() => {
      setStats({
        activePrograms: 12,
        totalRegistrations: 342,
        monthlyRevenue: 24500,
        upcomingEvents: 8,
      })
      setLoading(false)
    }, 500)
  }, [])

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Stats Grid */}
        <section className="mb-8">
          <h2 className="mb-4 text-lg font-semibold">Overview</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Active Programs */}
            <div className="group rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:bg-neutral-900 dark:border-neutral-800">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-600">
                  <Calendar className="h-6 w-6 text-white" />
                </div>
                <TrendingUp className="h-4 w-4 text-green-500" />
              </div>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">Active Programs</p>
              <p className="mt-1 text-3xl font-semibold">
                {loading ? '—' : stats.activePrograms}
              </p>
            </div>

            {/* Total Registrations */}
            <div className="group rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:bg-neutral-900 dark:border-neutral-800">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600">
                  <UserCheck className="h-6 w-6 text-white" />
                </div>
                <TrendingUp className="h-4 w-4 text-green-500" />
              </div>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">Registrations</p>
              <p className="mt-1 text-3xl font-semibold">
                {loading ? '—' : stats.totalRegistrations}
              </p>
            </div>

            {/* Monthly Revenue */}
            <div className="group rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:bg-neutral-900 dark:border-neutral-800">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600">
                  <DollarSign className="h-6 w-6 text-white" />
                </div>
                <TrendingUp className="h-4 w-4 text-green-500" />
              </div>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">Monthly Revenue</p>
              <p className="mt-1 text-3xl font-semibold">
                {loading ? '—' : `$${(stats.monthlyRevenue / 1000).toFixed(1)}k`}
              </p>
            </div>

            {/* Upcoming Events */}
            <div className="group rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:bg-neutral-900 dark:border-neutral-800">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-purple-600">
                  <MapPin className="h-6 w-6 text-white" />
                </div>
              </div>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">Upcoming Events</p>
              <p className="mt-1 text-3xl font-semibold">
                {loading ? '—' : stats.upcomingEvents}
              </p>
            </div>
          </div>
        </section>

        {/* Quick Actions */}
        <section className="mb-8">
          <h2 className="mb-4 text-lg font-semibold">Quick Actions</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Link
              to="/admin/programs"
              className="group rounded-xl border border-neutral-200 bg-white p-5 shadow-sm transition-all hover:shadow-md hover:border-blue-200 dark:bg-neutral-900 dark:border-neutral-800 dark:hover:border-blue-800"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                  <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="font-semibold group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    Manage Programs
                  </h3>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">
                    Create and edit programs
                  </p>
                </div>
              </div>
            </Link>

            <Link
              to="/admin/registrations"
              className="group rounded-xl border border-neutral-200 bg-white p-5 shadow-sm transition-all hover:shadow-md hover:border-indigo-200 dark:bg-neutral-900 dark:border-neutral-800 dark:hover:border-indigo-800"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-900/30">
                  <Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div>
                  <h3 className="font-semibold group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    View Registrations
                  </h3>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">
                    Manage participant data
                  </p>
                </div>
              </div>
            </Link>

            <Link
              to="/admin/facilities"
              className="group rounded-xl border border-neutral-200 bg-white p-5 shadow-sm transition-all hover:shadow-md hover:border-emerald-200 dark:bg-neutral-900 dark:border-neutral-800 dark:hover:border-emerald-800"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                  <MapPin className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-semibold group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    Manage Facilities
                  </h3>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">
                    Update facility info
                  </p>
                </div>
              </div>
            </Link>
          </div>
        </section>

        {/* Recent Activity Placeholder */}
        <section>
          <h2 className="mb-4 text-lg font-semibold">Recent Activity</h2>
          <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center shadow-sm dark:bg-neutral-900 dark:border-neutral-800">
            <Calendar className="mx-auto mb-3 h-12 w-12 text-neutral-300 dark:text-neutral-700" />
            <h3 className="mb-2 text-lg font-semibold">No recent activity</h3>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Activity will appear here as users interact with programs
            </p>
          </div>
        </section>
      </div>
    </AdminLayout>
  )
}
