import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { AdminLayout } from '@/components/AdminLayout'
import { Plus, Search, Eye, Edit, Trash2, Globe, EyeOff } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api/v1'

interface CommunityEvent {
  id: string
  title: string
  start_ts: string
  end_ts?: string
  category?: string
  visibility: 'draft' | 'hidden' | 'public'
  requires_rsvp: boolean
  capacity?: number
  location?: string
  updated_at: string
}

export function EventsList() {
  const [events, setEvents] = useState<CommunityEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    query: '',
    category: '',
    visibility: '',
  })

  useEffect(() => {
    fetchEvents()
  }, [filters])

  async function fetchEvents() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filters.query) params.set('query', filters.query)
      if (filters.category) params.set('category', filters.category)
      if (filters.visibility) params.set('visibility', filters.visibility)

      const token = localStorage.getItem('access_token')
      const response = await fetch(`${API_BASE}/admin/events?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) throw new Error('Failed to fetch events')

      const data = await response.json()
      setEvents(data.items || [])
    } catch (error) {
      console.error('Error fetching events:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this event?')) return

    try {
      const token = localStorage.getItem('access_token')
      const response = await fetch(`${API_BASE}/admin/events/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) throw new Error('Failed to delete event')

      fetchEvents()
    } catch (error) {
      console.error('Error deleting event:', error)
      alert('Failed to delete event')
    }
  }

  async function togglePublish(id: string, makePublic: boolean) {
    const endpoint = makePublic ? 'publish' : 'unpublish'

    try {
      const token = localStorage.getItem('access_token')
      const response = await fetch(`${API_BASE}/admin/events/${id}/${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) throw new Error('Failed to update visibility')

      fetchEvents()
    } catch (error) {
      console.error('Error updating visibility:', error)
      alert('Failed to update event visibility')
    }
  }

  function formatDate(dateString: string) {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  function getVisibilityBadge(visibility: string) {
    const styles = {
      public: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
      draft: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
      hidden: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
    }
    return styles[visibility as keyof typeof styles] || styles.draft
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Community Events</h1>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Manage public calendar events
            </p>
          </div>
          <Link
            to="/admin/events/new"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                placeholder="Search events..."
                value={filters.query}
                onChange={(e) => setFilters({ ...filters, query: e.target.value })}
                className="w-full rounded-lg border border-neutral-200 bg-white pl-10 pr-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
              />
            </div>
          </div>

          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <option value="">All categories</option>
            <option value="Community">Community</option>
            <option value="Sports">Sports</option>
            <option value="Youth">Youth</option>
            <option value="Senior">Senior</option>
            <option value="Holiday">Holiday</option>
          </select>

          <select
            value={filters.visibility}
            onChange={(e) => setFilters({ ...filters, visibility: e.target.value })}
            className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <option value="">All visibility</option>
            <option value="public">Public</option>
            <option value="draft">Draft</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>

        {/* Events Table */}
        <div className="rounded-xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                    Title
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                    Date/Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                    Visibility
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                    Capacity
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-neutral-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-sm text-neutral-500">
                      Loading events...
                    </td>
                  </tr>
                ) : events.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-sm text-neutral-500">
                      No events found. Create your first event!
                    </td>
                  </tr>
                ) : (
                  events.map((event) => (
                    <tr key={event.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium">{event.title}</div>
                        {event.location && (
                          <div className="text-xs text-neutral-500">{event.location}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-neutral-600 dark:text-neutral-400">
                        {formatDate(event.start_ts)}
                      </td>
                      <td className="px-6 py-4">
                        {event.category && (
                          <span className="inline-flex rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                            {event.category}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getVisibilityBadge(event.visibility)}`}>
                          {event.visibility}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-neutral-600 dark:text-neutral-400">
                        {event.capacity ? event.capacity : '—'}
                        {event.requires_rsvp && <span className="ml-1 text-xs">(RSVP)</span>}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => togglePublish(event.id, event.visibility !== 'public')}
                            className="rounded p-1 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                            title={event.visibility === 'public' ? 'Unpublish' : 'Publish'}
                          >
                            {event.visibility === 'public' ? (
                              <EyeOff className="h-4 w-4 text-neutral-600" />
                            ) : (
                              <Globe className="h-4 w-4 text-neutral-600" />
                            )}
                          </button>
                          <Link
                            to={`/admin/events/${event.id}`}
                            className="rounded p-1 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                            title="Edit"
                          >
                            <Edit className="h-4 w-4 text-neutral-600" />
                          </Link>
                          <button
                            onClick={() => handleDelete(event.id)}
                            className="rounded p-1 hover:bg-red-50 dark:hover:bg-red-900/20"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
