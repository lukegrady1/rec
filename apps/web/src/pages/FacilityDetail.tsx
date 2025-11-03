import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { AppLayout } from '@/components/AppLayout'
import { AvailabilityPicker } from '@/components/facilities/AvailabilityPicker'
import { ReservationModal } from '@/components/facilities/ReservationModal'
import { useAvailability } from '@/hooks/useAvailability'
import { fetchJSON } from '@/lib/api'
import { MapPin, DollarSign, Clock, Users, ArrowLeft } from 'lucide-react'

interface FacilityDetail {
  id: string
  name: string
  type: string
  description?: string
  address?: string
  image_urls: string[]
  surface_type?: string
  indoor: boolean
  amenities: string[]
  hourly_rate_cents: number
  min_booking_minutes: number
  booking_increment: number
  buffer_before_min: number
  buffer_after_min: number
  max_advance_days: number
  cancellation_policy?: string
}

export function FacilityDetail() {
  const { id } = useParams<{ id: string }>()
  const [sp] = useSearchParams()
  const navigate = useNavigate()
  const [facility, setFacility] = useState<FacilityDetail | null>(null)
  const [selection, setSelection] = useState<{ start?: Date; end?: Date }>({})

  useEffect(() => {
    if (id) {
      fetchJSON(`/orgs/demo-org/portal/facilities/${id}`)
        .then(setFacility)
        .catch((err) => {
          console.error('Failed to fetch facility:', err)
        })
    }
  }, [id])

  const initialRange = useMemo(() => {
    const d = sp.get('date') ? new Date(sp.get('date')!) : new Date()
    const from = new Date(d.getFullYear(), d.getMonth(), d.getDate())
    const to = new Date(from)
    to.setDate(to.getDate() + 7)
    return { from, to }
  }, [sp])

  const { data, loading, setRange } = useAvailability(id!, initialRange)

  if (!facility) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-6xl px-4 py-6">
          <div className="text-center">Loading facility...</div>
        </div>
      </AppLayout>
    )
  }

  const minutes = selection.start && selection.end
    ? Math.round((selection.end.getTime() - selection.start.getTime()) / 60000)
    : 0

  const priceCents = minutes > 0
    ? Math.round((minutes / 60) * facility.hourly_rate_cents)
    : 0

  return (
    <AppLayout>
      <div className="mx-auto max-w-6xl px-4 py-6">
        {/* Back button */}
        <button
          onClick={() => navigate('/rentals')}
          className="mb-4 inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to facilities
        </button>

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold">{facility.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-neutral-600 dark:text-neutral-400">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              {facility.address || 'Address not available'}
            </span>
            <span>•</span>
            <span>{facility.type}</span>
            <span>•</span>
            <span>{facility.indoor ? 'Indoor' : 'Outdoor'}</span>
            {facility.surface_type && (
              <>
                <span>•</span>
                <span>{facility.surface_type}</span>
              </>
            )}
          </div>
        </div>

        {/* Images */}
        {facility.image_urls && facility.image_urls.length > 0 && (
          <div className="mb-6">
            <div className="grid gap-2 md:grid-cols-2">
              <img
                src={facility.image_urls[0]}
                alt={facility.name}
                className="aspect-video w-full rounded-xl object-cover"
              />
              {facility.image_urls.length > 1 && (
                <div className="grid gap-2 grid-cols-2">
                  {facility.image_urls.slice(1, 5).map((url, i) => (
                    <img
                      key={i}
                      src={url}
                      alt={`${facility.name} ${i + 2}`}
                      className="aspect-square w-full rounded-xl object-cover"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Main content */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left column - Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            {facility.description && (
              <div className="rounded-xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
                <h2 className="mb-3 text-lg font-semibold">About</h2>
                <p className="text-neutral-600 dark:text-neutral-400">
                  {facility.description}
                </p>
              </div>
            )}

            {/* Amenities */}
            {facility.amenities && facility.amenities.length > 0 && (
              <div className="rounded-xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
                <h2 className="mb-3 text-lg font-semibold">Amenities</h2>
                <div className="flex flex-wrap gap-2">
                  {facility.amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="inline-flex rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Availability Picker */}
            <div className="rounded-xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
              <h2 className="mb-4 text-lg font-semibold">Select Date & Time</h2>
              <AvailabilityPicker
                loading={loading}
                availability={data}
                onRangeChange={setRange}
                selection={selection}
                onSelectionChange={setSelection}
                rules={{
                  min: facility.min_booking_minutes,
                  step: facility.booking_increment,
                }}
              />
            </div>
          </div>

          {/* Right column - Pricing & Reservation */}
          <div className="space-y-6">
            {/* Pricing card */}
            <div className="sticky top-6 rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
              <div className="mb-4 flex items-baseline gap-2">
                <span className="text-3xl font-bold">
                  ${(facility.hourly_rate_cents / 100).toFixed(2)}
                </span>
                <span className="text-neutral-500">/hour</span>
              </div>

              {/* Booking rules */}
              <div className="mb-4 space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span>Min. {facility.min_booking_minutes} minutes</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  <span>{facility.booking_increment} min increments</span>
                </div>
              </div>

              {/* Price breakdown */}
              {minutes > 0 && (
                <div className="mb-4 rounded-lg border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-800/50">
                  <div className="mb-2 flex justify-between text-sm">
                    <span>Duration</span>
                    <span>{Math.floor(minutes / 60)}h {minutes % 60}m</span>
                  </div>
                  <div className="flex justify-between border-t border-neutral-200 pt-2 font-semibold dark:border-neutral-700">
                    <span>Total</span>
                    <span>${(priceCents / 100).toFixed(2)}</span>
                  </div>
                </div>
              )}

              {/* Reserve button */}
              <ReservationModal
                facilityId={facility.id}
                selection={selection}
                disabled={!selection.start || !selection.end || minutes < facility.min_booking_minutes}
                onSuccess={(reservationId) => {
                  navigate('/account?tab=reservations')
                }}
                priceCents={priceCents}
              />

              {/* Policy */}
              {facility.cancellation_policy && (
                <div className="mt-4 text-xs text-neutral-500 dark:text-neutral-400">
                  <p className="font-medium mb-1">Cancellation Policy</p>
                  <p>{facility.cancellation_policy}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
