import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AdminLayout } from '@/components/AdminLayout'
import { ArrowLeft, Save } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api/v1'

interface EventForm {
  title: string
  description: string
  start_ts: string
  end_ts: string
  all_day: boolean
  location: string
  category: string
  capacity: string
  requires_rsvp: boolean
  visibility: 'draft' | 'hidden' | 'public'
  featured: boolean
  image_url: string
}

export function EventEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState<EventForm>({
    title: '',
    description: '',
    start_ts: '',
    end_ts: '',
    all_day: false,
    location: '',
    category: '',
    capacity: '',
    requires_rsvp: false,
    visibility: 'draft',
    featured: false,
    image_url: '',
  })

  useEffect(() => {
    if (id) {
      fetchEvent(id)
    }
  }, [id])

  async function fetchEvent(eventId: string) {
    try {
      const token = localStorage.getItem('access_token')
      const response = await fetch(`${API_BASE}/admin/events/${eventId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) throw new Error('Failed to fetch event')

      const event = await response.json()
      setForm({
        title: event.title || '',
        description: event.description || '',
        start_ts: event.start_ts ? event.start_ts.slice(0, 16) : '',
        end_ts: event.end_ts ? event.end_ts.slice(0, 16) : '',
        all_day: event.all_day || false,
        location: event.location || '',
        category: event.category || '',
        capacity: event.capacity ? String(event.capacity) : '',
        requires_rsvp: event.requires_rsvp || false,
        visibility: event.visibility || 'draft',
        featured: event.featured || false,
        image_url: event.image_url || '',
      })
    } catch (error) {
      console.error('Error fetching event:', error)
      alert('Failed to load event')
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const token = localStorage.getItem('access_token')
      const payload = {
        title: form.title,
        description: form.description || null,
        start_ts: new Date(form.start_ts).toISOString(),
        end_ts: form.end_ts ? new Date(form.end_ts).toISOString() : null,
        all_day: form.all_day,
        location: form.location || null,
        category: form.category || null,
        capacity: form.capacity ? parseInt(form.capacity) : null,
        requires_rsvp: form.requires_rsvp,
        visibility: form.visibility,
        featured: form.featured,
        image_url: form.image_url || null,
      }

      const url = id
        ? `${API_BASE}/admin/events/${id}`
        : `${API_BASE}/admin/events`

      const method = id ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) throw new Error('Failed to save event')

      navigate('/admin/events')
    } catch (error) {
      console.error('Error saving event:', error)
      alert('Failed to save event')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AdminLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/admin/events')}
            className="rounded-lg p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold">
              {id ? 'Edit Event' : 'Create Event'}
            </h1>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              {id ? 'Update event details' : 'Add a new community event'}
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <h2 className="mb-4 text-lg font-semibold">Basic Information</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
                  placeholder="Enter event title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Description
                </label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
                  placeholder="Enter event description"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Start Date/Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.start_ts}
                    onChange={(e) => setForm({ ...form, start_ts: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    End Date/Time
                  </label>
                  <input
                    type="datetime-local"
                    value={form.end_ts}
                    onChange={(e) => setForm({ ...form, end_ts: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.all_day}
                    onChange={(e) => setForm({ ...form, all_day: e.target.checked })}
                    className="h-4 w-4 rounded border-neutral-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium">All-day event</span>
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Location
                  </label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
                    placeholder="Event location"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
                  >
                    <option value="">Select category</option>
                    <option value="Community">Community</option>
                    <option value="Sports">Sports</option>
                    <option value="Youth">Youth</option>
                    <option value="Senior">Senior</option>
                    <option value="Holiday">Holiday</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <h2 className="mb-4 text-lg font-semibold">Registration & Capacity</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Capacity
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
                  placeholder="Maximum attendees"
                />
              </div>

              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.requires_rsvp}
                    onChange={(e) => setForm({ ...form, requires_rsvp: e.target.checked })}
                    className="h-4 w-4 rounded border-neutral-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium">Requires RSVP</span>
                </label>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <h2 className="mb-4 text-lg font-semibold">Visibility</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Visibility Status
                </label>
                <select
                  value={form.visibility}
                  onChange={(e) => setForm({ ...form, visibility: e.target.value as any })}
                  className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
                >
                  <option value="draft">Draft</option>
                  <option value="hidden">Hidden</option>
                  <option value="public">Public</option>
                </select>
                <p className="mt-1 text-xs text-neutral-500">
                  Only public events appear on the community calendar
                </p>
              </div>

              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="h-4 w-4 rounded border-neutral-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium">Featured event</span>
                </label>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/admin/events')}
              className="rounded-lg border border-neutral-200 px-4 py-2 text-sm font-medium hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              <Save className="h-4 w-4" />
              {loading ? 'Saving...' : id ? 'Update Event' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  )
}
