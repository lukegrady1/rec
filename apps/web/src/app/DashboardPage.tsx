import { Link } from 'react-router-dom'
import { Users, Calendar, DollarSign, Plus, List, BookOpen, TrendingUp, Activity, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function DashboardPage() {
  const orgSlug = 'demo-org' // TODO: Get from context

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Recreation Dashboard
              </h1>
              <p className="text-sm text-gray-500 mt-1">Demo Recreation Department</p>
            </div>
            <div className="flex gap-3">
              <Link to={`/${orgSlug}/programs`}>
                <Button variant="outline" className="shadow-sm hover:shadow-md transition-all">
                  <BookOpen className="h-4 w-4 mr-2" />
                  Public Site
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0 shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-blue-100">
                Active Programs
              </CardTitle>
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <Activity className="h-5 w-5 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold">--</div>
              <p className="text-sm text-blue-100 mt-2 flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                Currently accepting registrations
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white border-0 shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-indigo-100">
                Total Registrations
              </CardTitle>
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <Users className="h-5 w-5 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold">--</div>
              <p className="text-sm text-indigo-100 mt-2 flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                All active enrollments
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-0 shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-emerald-100">
                Revenue (MTD)
              </CardTitle>
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <DollarSign className="h-5 w-5 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold">$--</div>
              <p className="text-sm text-emerald-100 mt-2 flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                Month-to-date revenue
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-xl">Quick Actions</CardTitle>
            <p className="text-sm text-gray-500 mt-1">Common tasks and shortcuts</p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link to="/admin/programs">
                <Button className="w-full h-auto py-6 flex flex-col items-center gap-3 bg-gradient-to-br from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md hover:shadow-lg transition-all text-white border-0">
                  <div className="p-3 bg-white/20 rounded-full">
                    <Plus className="h-6 w-6" />
                  </div>
                  <span className="font-medium">Create Program</span>
                </Button>
              </Link>

              <Link to={`/${orgSlug}/programs`}>
                <Button className="w-full h-auto py-6 flex flex-col items-center gap-3 bg-white hover:bg-gray-50 shadow-md hover:shadow-lg transition-all border border-gray-200" variant="outline">
                  <div className="p-3 bg-blue-50 rounded-full">
                    <BookOpen className="h-6 w-6 text-blue-600" />
                  </div>
                  <span className="font-medium text-gray-700">Browse Programs</span>
                </Button>
              </Link>

              <Link to="/admin/programs">
                <Button className="w-full h-auto py-6 flex flex-col items-center gap-3 bg-white hover:bg-gray-50 shadow-md hover:shadow-lg transition-all border border-gray-200" variant="outline">
                  <div className="p-3 bg-indigo-50 rounded-full">
                    <List className="h-6 w-6 text-indigo-600" />
                  </div>
                  <span className="font-medium text-gray-700">Manage Programs</span>
                </Button>
              </Link>

              <Button
                className="w-full h-auto py-6 flex flex-col items-center gap-3 bg-white shadow-md border border-gray-200 opacity-60 cursor-not-allowed"
                variant="outline"
                disabled
              >
                <div className="p-3 bg-gray-50 rounded-full">
                  <Calendar className="h-6 w-6 text-gray-400" />
                </div>
                <span className="font-medium text-gray-400">View Calendar</span>
                <span className="text-xs text-gray-400">Coming Soon</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Management Links */}
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">Manage Your Department</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Link to="/admin/programs" className="group">
              <Card className="border-0 shadow-md hover:shadow-xl transition-all bg-white/80 backdrop-blur-sm h-full group-hover:scale-105 duration-200">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-3 text-lg">
                      <div className="p-2 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition-colors">
                        <Activity className="h-5 w-5 text-blue-600" />
                      </div>
                      Programs
                    </CardTitle>
                    <div className="text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">→</div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    Create and manage recreation programs, set capacity, pricing, and schedules.
                  </p>
                  <div className="mt-4 inline-flex items-center text-sm font-medium text-blue-600">
                    Manage Programs
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Card className="border-0 shadow-md bg-white/60 backdrop-blur-sm h-full relative overflow-hidden">
              <div className="absolute top-2 right-2 bg-yellow-100 text-yellow-700 text-xs font-medium px-2 py-1 rounded-full">
                Coming Soon
              </div>
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-lg text-gray-400">
                  <div className="p-2 bg-gray-100 rounded-lg">
                    <Users className="h-5 w-5 text-gray-400" />
                  </div>
                  Registrations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-500 leading-relaxed">
                  View and manage participant registrations, rosters, and waitlists.
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md bg-white/60 backdrop-blur-sm h-full relative overflow-hidden">
              <div className="absolute top-2 right-2 bg-yellow-100 text-yellow-700 text-xs font-medium px-2 py-1 rounded-full">
                Coming Soon
              </div>
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-lg text-gray-400">
                  <div className="p-2 bg-gray-100 rounded-lg">
                    <MapPin className="h-5 w-5 text-gray-400" />
                  </div>
                  Facilities
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Manage facilities, bookings, and prevent scheduling conflicts.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
