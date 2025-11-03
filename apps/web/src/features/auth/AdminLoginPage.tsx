import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Eye, EyeOff, Lock, Mail, Shield } from 'lucide-react'

export function AdminLoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      await login(email, password)

      // Fetch user profile to verify admin role
      const token = localStorage.getItem('access_token')
      const response = await fetch('http://localhost:8080/api/v1/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const userData = await response.json()
        const user = userData.user
        const organizations = userData.organizations || []

        // Check if user is admin or staff
        const isAdmin = user.is_superadmin ||
          organizations.some((org: any) => org.role === 'ADMIN' || org.role === 'STAFF')

        if (isAdmin) {
          navigate('/admin/dashboard')
        } else {
          setError('Access denied. Admin credentials required.')
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
        }
      } else {
        setError('Failed to verify credentials.')
      }
    } catch (err: any) {
      setError('Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-b from-neutral-50 to-white dark:from-neutral-950 dark:to-neutral-900">
      <section
        className="w-[90%] max-w-md rounded-2xl border border-neutral-200 bg-white/80 p-8 shadow-xl backdrop-blur dark:bg-neutral-900/70 dark:border-neutral-800"
        aria-labelledby="admin-login-title"
      >
        <div className="mb-6 flex items-center justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg">
            <Shield className="h-7 w-7 text-white" />
          </div>
        </div>

        <h1 id="admin-login-title" className="mb-1 text-center text-2xl font-semibold tracking-tight">
          Admin Sign In
        </h1>
        <p className="mb-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
          Secure access to the Recreation Admin Dashboard
        </p>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-medium">
              <Mail className="h-4 w-4" /> Email
            </span>
            <input
              type="email"
              autoComplete="username"
              required
              className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 outline-none ring-0 transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:bg-neutral-950 dark:border-neutral-800 dark:focus:border-blue-500 dark:focus:ring-blue-900/30"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@demo.org"
            />
          </label>

          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-medium">
              <Lock className="h-4 w-4" /> Password
            </span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 pr-11 outline-none ring-0 transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:bg-neutral-950 dark:border-neutral-800 dark:focus:border-blue-500 dark:focus:ring-blue-900/30"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((s) => !s)}
              >
                {showPassword ? <EyeOff className="h-4 w-4 text-neutral-500" /> : <Eye className="h-4 w-4 text-neutral-500" />}
              </button>
            </div>
          </label>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 font-semibold text-white shadow-md transition hover:from-blue-700 hover:to-indigo-700 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed dark:from-blue-500 dark:to-indigo-500"
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>

          <div className="flex items-center justify-between pt-2 text-sm text-neutral-500 dark:text-neutral-400">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="h-4 w-4 rounded border-neutral-300 text-blue-600 focus:ring-2 focus:ring-blue-500" />
              <span>Remember me</span>
            </label>
            <a className="underline-offset-4 hover:underline hover:text-neutral-700 dark:hover:text-neutral-300" href="/support">
              Need help?
            </a>
          </div>
        </form>

        <div className="mt-6 border-t border-neutral-200 pt-6 text-center dark:border-neutral-800">
          <Link to="/" className="text-sm text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-300">
            ← Back to public site
          </Link>
        </div>
      </section>
    </main>
  )
}
