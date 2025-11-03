import { useEffect, useState } from 'react'
import { fetchJSON } from '@/lib/api'

export function useEvents(
  range: { from: Date; to: Date },
  filters: { q?: string; category?: string; location?: string }
) {
  const [events, setEvents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams({
      from: range.from.toISOString().slice(0, 10),
      to: range.to.toISOString().slice(0, 10),
    })
    if (filters.q) params.set('q', filters.q)
    if (filters.category) params.set('category', filters.category)
    if (filters.location) params.set('location', filters.location)

    setLoading(true)
    setError(null)

    fetchJSON(`/portal/events?${params.toString()}`, { credentials: 'include' })
      .then((res) => {
        const mapped = (res.items || []).map((e: any) => ({
          id: e.id,
          title: e.title,
          start: new Date(e.start_ts),
          end: e.end_ts ? new Date(e.end_ts) : new Date(e.start_ts),
          allDay: !!e.all_day,
          location: e.location,
          category: e.category || 'Default',
          raw: e,
        }))
        setEvents(mapped)
      })
      .catch(() => setError('Failed to load'))
      .finally(() => setLoading(false))
  }, [range.from.valueOf(), range.to.valueOf(), filters.q, filters.category, filters.location])

  return { events, loading, error }
}
