import { useEffect, useState } from 'react'
import { fetchJSON } from '@/lib/api'

export interface TimeBlock {
  start_ts: string
  end_ts: string
}

export interface AvailabilityData {
  timezone: string
  range: {
    from: string
    to: string
  }
  booked: TimeBlock[]
  bookable_windows: TimeBlock[]
  rules: {
    min_booking_minutes: number
    booking_increment: number
    buffer_before_min: number
    buffer_after_min: number
    max_advance_days: number
    hourly_rate_cents: number
  }
}

export function useAvailability(facilityId: string, initialRange: { from: Date; to: Date }) {
  const [range, setRange] = useState(initialRange)
  const [data, setData] = useState<AvailabilityData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!facilityId) return

    const params = new URLSearchParams({
      from: range.from.toISOString().slice(0, 10),
      to: range.to.toISOString().slice(0, 10),
    })

    setLoading(true)
    fetchJSON(`/orgs/demo-org/portal/facilities/${facilityId}/availability?${params}`)
      .then(setData)
      .catch((err) => {
        console.error('Failed to fetch availability:', err)
        setData(null)
      })
      .finally(() => setLoading(false))
  }, [facilityId, range.from.valueOf(), range.to.valueOf()])

  return { data, loading, setRange }
}
