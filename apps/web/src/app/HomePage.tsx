import { Link } from 'react-router-dom'
import { Calendar, Users, MapPin } from 'lucide-react'
import { AppLayout } from '@/components/AppLayout'

export function HomePage() {
  const orgSlug = 'demo-org' // TODO: Get from context or route

  return (
    <AppLayout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-16">
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            Welcome to Your Community
            <span className="block mt-2 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Recreation Programs
            </span>
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Discover sports, classes, and activities for all ages. Register online, manage your family's schedule, and stay connected with your community.
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              to={`/${orgSlug}/programs`}
              className="px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all text-lg"
            >
              Browse Programs
            </Link>
            <Link
              to="/register"
              className="px-8 py-4 bg-white text-gray-700 border-2 border-gray-300 rounded-lg font-semibold hover:bg-gray-50 hover:border-gray-400 shadow-md hover:shadow-lg transition-all text-lg"
            >
              Create Account
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 mt-20">
          <div className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl shadow-lg hover:shadow-xl transition-shadow border border-gray-200">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mb-6">
              <Calendar className="h-8 w-8 text-white" />
            </div>
            <h3 className="text-2xl font-bold mb-3 text-gray-900">Programs & Activities</h3>
            <p className="text-gray-600 leading-relaxed">
              Browse sports leagues, fitness classes, camps, and recreational activities for all ages and skill levels.
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl shadow-lg hover:shadow-xl transition-shadow border border-gray-200">
            <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center mb-6">
              <Users className="h-8 w-8 text-white" />
            </div>
            <h3 className="text-2xl font-bold mb-3 text-gray-900">Easy Registration</h3>
            <p className="text-gray-600 leading-relaxed">
              Register your family online with our simple, secure registration system. Manage multiple participants in one account.
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl shadow-lg hover:shadow-xl transition-shadow border border-gray-200">
            <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center mb-6">
              <MapPin className="h-8 w-8 text-white" />
            </div>
            <h3 className="text-2xl font-bold mb-3 text-gray-900">Community Facilities</h3>
            <p className="text-gray-600 leading-relaxed">
              Access our parks, fields, gyms, and community centers. View schedules and availability in real-time.
            </p>
          </div>
        </div>

        {/* Call to Action */}
        <div className="mt-20 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl shadow-2xl p-12 text-center text-white">
          <h3 className="text-3xl font-bold mb-4">Ready to Get Started?</h3>
          <p className="text-xl mb-8 text-blue-100">
            Join thousands of families enjoying our recreation programs
          </p>
          <Link
            to={`/${orgSlug}/programs`}
            className="inline-block px-8 py-4 bg-white text-blue-600 rounded-lg font-bold hover:bg-gray-50 shadow-lg hover:shadow-xl transition-all text-lg"
          >
            Explore Programs Now
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white/80 backdrop-blur-md border-t border-gray-200 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center text-gray-600">
          <p>© 2025 Demo Recreation Department. Built with modern technology for modern communities.</p>
        </div>
      </footer>
      </div>
    </AppLayout>
  )
}
