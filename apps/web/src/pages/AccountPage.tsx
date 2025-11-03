import { useEffect, useState } from 'react'
import { AppLayout } from '@/components/AppLayout'
import { useAuth } from '@/hooks/useAuth'

const API_BASE_URL = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api/v1'

interface AccountData {
  id: string
  email: string
  first_name?: string
  last_name?: string
  phone?: string
  address_line1?: string
  address_line2?: string
  city?: string
  state?: string
  postal_code?: string
  avatar_url?: string
  comm_email: boolean
  comm_sms: boolean
  is_superadmin: boolean
}

export function AccountPage() {
  const { refresh } = useAuth()
  const [form, setForm] = useState<AccountData | null>(null)
  const [saving, setSaving] = useState(false)
  const [pw, setPw] = useState({ old_password: '', new_password: '' })
  const [pwSaving, setPwSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    fetchAccount()
  }, [])

  async function fetchAccount() {
    try {
      const token = localStorage.getItem('access_token')
      const response = await fetch(`${API_BASE_URL}/account`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setForm(data.data || data)
      } else {
        setError('Failed to load account')
      }
    } catch (err) {
      setError('Failed to load account')
      console.error('Failed to fetch account:', err)
    }
  }

  function update<K extends keyof AccountData>(key: K, value: AccountData[K]) {
    setForm((f) => f ? { ...f, [key]: value } : null)
  }

  async function saveProfile() {
    if (!form) return

    setSaving(true)
    setError(null)
    setSuccess(null)

    const payload = {
      first_name: form.first_name,
      last_name: form.last_name,
      phone: form.phone,
      address_line1: form.address_line1,
      address_line2: form.address_line2,
      city: form.city,
      state: form.state,
      postal_code: form.postal_code,
      comm_email: form.comm_email,
      comm_sms: form.comm_sms,
      avatar_url: form.avatar_url,
    }

    try {
      const token = localStorage.getItem('access_token')
      const res = await fetch(`${API_BASE_URL}/account`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      setSaving(false)

      if (res.ok) {
        await refresh() // Refresh user data
        setSuccess('Profile updated.')
        setTimeout(() => setSuccess(null), 3000)
      } else {
        const err = await res.json().catch(() => ({ error: 'Update failed' }))
        setError(err.error || 'Update failed.')
      }
    } catch (err) {
      setSaving(false)
      setError('Update failed.')
      console.error('Failed to save profile:', err)
    }
  }

  async function changePassword() {
    if (!pw.old_password || !pw.new_password) {
      setError('Fill both password fields.')
      return
    }

    setPwSaving(true)
    setError(null)
    setSuccess(null)

    try {
      const token = localStorage.getItem('access_token')
      const res = await fetch(`${API_BASE_URL}/account/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(pw),
      })

      setPwSaving(false)

      if (res.ok) {
        setPw({ old_password: '', new_password: '' })
        setSuccess('Password updated.')
        setTimeout(() => setSuccess(null), 3000)
      } else {
        const err = await res.json().catch(() => ({ error: 'Could not change password' }))
        setError(err.error || 'Could not change password.')
      }
    } catch (err) {
      setPwSaving(false)
      setError('Could not change password.')
      console.error('Failed to change password:', err)
    }
  }

  if (!form) {
    return (
      <AppLayout>
        <div className="p-6 flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl p-4">
        <h1 className="mb-4 text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">Account</h1>

        {/* Success/Error Messages */}
        {success && (
          <div className="mb-4 rounded-lg bg-green-50 p-4 text-green-800 dark:bg-green-900/20 dark:text-green-200">
            {success}
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-800 dark:bg-red-900/20 dark:text-red-200">
            {error}
          </div>
        )}

        {/* Profile */}
        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:bg-neutral-900 dark:border-neutral-800">
          <h2 className="mb-2 text-lg font-medium text-gray-900 dark:text-white">Profile</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <div className="mb-1 text-sm text-gray-700 dark:text-neutral-300">First name</div>
              <input
                className="w-full rounded-xl border border-gray-300 px-3 py-2 dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
                value={form.first_name || ''}
                onChange={(e) => update('first_name', e.target.value)}
              />
            </label>
            <label className="block">
              <div className="mb-1 text-sm text-gray-700 dark:text-neutral-300">Last name</div>
              <input
                className="w-full rounded-xl border border-gray-300 px-3 py-2 dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
                value={form.last_name || ''}
                onChange={(e) => update('last_name', e.target.value)}
              />
            </label>
            <label className="block sm:col-span-2">
              <div className="mb-1 text-sm text-gray-700 dark:text-neutral-300">Avatar URL (optional)</div>
              <input
                className="w-full rounded-xl border border-gray-300 px-3 py-2 dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
                value={form.avatar_url || ''}
                onChange={(e) => update('avatar_url', e.target.value)}
              />
            </label>
          </div>
        </section>

        {/* Contact & Address */}
        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:bg-neutral-900 dark:border-neutral-800">
          <h2 className="mb-2 text-lg font-medium text-gray-900 dark:text-white">Contact & Address</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <div className="mb-1 text-sm text-gray-700 dark:text-neutral-300">Email</div>
              <input
                disabled
                className="w-full rounded-xl border border-gray-300 px-3 py-2 opacity-70 dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
                value={form.email}
              />
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                Email changes require verification (handled on a separate flow).
              </p>
            </label>
            <label className="block">
              <div className="mb-1 text-sm text-gray-700 dark:text-neutral-300">Phone</div>
              <input
                className="w-full rounded-xl border border-gray-300 px-3 py-2 dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
                value={form.phone || ''}
                onChange={(e) => update('phone', e.target.value)}
              />
            </label>

            <label className="block sm:col-span-2">
              <div className="mb-1 text-sm text-gray-700 dark:text-neutral-300">Address line 1</div>
              <input
                className="w-full rounded-xl border border-gray-300 px-3 py-2 dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
                value={form.address_line1 || ''}
                onChange={(e) => update('address_line1', e.target.value)}
              />
            </label>
            <label className="block sm:col-span-2">
              <div className="mb-1 text-sm text-gray-700 dark:text-neutral-300">Address line 2</div>
              <input
                className="w-full rounded-xl border border-gray-300 px-3 py-2 dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
                value={form.address_line2 || ''}
                onChange={(e) => update('address_line2', e.target.value)}
              />
            </label>

            <label className="block">
              <div className="mb-1 text-sm text-gray-700 dark:text-neutral-300">City</div>
              <input
                className="w-full rounded-xl border border-gray-300 px-3 py-2 dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
                value={form.city || ''}
                onChange={(e) => update('city', e.target.value)}
              />
            </label>
            <label className="block">
              <div className="mb-1 text-sm text-gray-700 dark:text-neutral-300">State</div>
              <input
                className="w-full rounded-xl border border-gray-300 px-3 py-2 dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
                value={form.state || ''}
                onChange={(e) => update('state', e.target.value)}
              />
            </label>
            <label className="block">
              <div className="mb-1 text-sm text-gray-700 dark:text-neutral-300">Postal code</div>
              <input
                className="w-full rounded-xl border border-gray-300 px-3 py-2 dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
                value={form.postal_code || ''}
                onChange={(e) => update('postal_code', e.target.value)}
              />
            </label>
          </div>
        </section>

        {/* Notifications */}
        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:bg-neutral-900 dark:border-neutral-800">
          <h2 className="mb-2 text-lg font-medium text-gray-900 dark:text-white">Notifications</h2>
          <label className="mb-2 flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.comm_email}
              onChange={(e) => update('comm_email', e.target.checked)}
              className="h-4 w-4"
            />
            <span className="text-gray-700 dark:text-neutral-300">Email updates (registrations, reminders)</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.comm_sms}
              onChange={(e) => update('comm_sms', e.target.checked)}
              className="h-4 w-4"
            />
            <span className="text-gray-700 dark:text-neutral-300">SMS updates (time-sensitive alerts)</span>
          </label>
        </section>

        {/* Security */}
        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:bg-neutral-900 dark:border-neutral-800">
          <h2 className="mb-2 text-lg font-medium text-gray-900 dark:text-white">Security</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <div className="mb-1 text-sm text-gray-700 dark:text-neutral-300">Current password</div>
              <input
                type="password"
                className="w-full rounded-xl border border-gray-300 px-3 py-2 dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
                value={pw.old_password}
                onChange={(e) => setPw({ ...pw, old_password: e.target.value })}
              />
            </label>
            <label className="block">
              <div className="mb-1 text-sm text-gray-700 dark:text-neutral-300">New password</div>
              <input
                type="password"
                className="w-full rounded-xl border border-gray-300 px-3 py-2 dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
                value={pw.new_password}
                onChange={(e) => setPw({ ...pw, new_password: e.target.value })}
              />
            </label>
          </div>
          <button
            onClick={changePassword}
            disabled={pwSaving}
            className="mt-3 rounded-xl bg-gray-900 px-4 py-2 text-white disabled:opacity-50 hover:bg-gray-800 transition-colors dark:bg-white dark:text-black dark:hover:bg-gray-100"
          >
            {pwSaving ? 'Updating…' : 'Update Password'}
          </button>
        </section>

        {/* Save */}
        <div className="flex justify-end">
          <button
            onClick={saveProfile}
            disabled={saving}
            className="rounded-xl bg-blue-600 px-6 py-2 text-white disabled:opacity-50 hover:bg-blue-700 transition-colors"
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </AppLayout>
  )
}
