import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, Calendar, Clock, DollarSign, AlertCircle } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api/v1'

interface ReservationModalProps {
  facilityId: string
  selection: { start?: Date; end?: Date }
  disabled: boolean
  onSuccess: (reservationId: string) => void
  priceCents: number
}

export function ReservationModal({
  facilityId,
  selection,
  disabled,
  onSuccess,
  priceCents,
}: ReservationModalProps) {
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notes, setNotes] = useState('')

  const handleReserve = async () => {
    if (!selection.start || !selection.end) return

    setLoading(true)
    setError(null)

    try {
      const token = localStorage.getItem('access_token')
      if (!token) {
        // Redirect to login with return URL
        navigate(`/login?redirect=/rentals/${facilityId}`)
        return
      }

      const response = await fetch(`${API_BASE}/reservations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          facilityId,
          start_ts: selection.start.toISOString(),
          end_ts: selection.end.toISOString(),
          notes: notes || null,
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.message || 'Failed to create reservation')
      }

      const data = await response.json()
      setIsOpen(false)
      onSuccess(data.id)
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const durationMinutes = selection.start && selection.end
    ? Math.round((selection.end.getTime() - selection.start.getTime()) / 60000)
    : 0

  return (
    <>
      {/* Reserve Button */}
      <button
        onClick={() => setIsOpen(true)}
        disabled={disabled}
        className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        Reserve Now
      </button>

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-neutral-200 p-4 dark:border-neutral-800">
              <h2 className="text-lg font-semibold">Confirm Reservation</h2>
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-4">
              {/* Selected times */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-neutral-500" />
                  <span className="font-medium">Start:</span>
                  <span className="text-neutral-600 dark:text-neutral-400">
                    {selection.start?.toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4 text-neutral-500" />
                  <span className="font-medium">Duration:</span>
                  <span className="text-neutral-600 dark:text-neutral-400">
                    {Math.floor(durationMinutes / 60)}h {durationMinutes % 60}m
                  </span>
                </div>

                <div className="flex items-center gap-2 text-sm">
                  <DollarSign className="h-4 w-4 text-neutral-500" />
                  <span className="font-medium">Total:</span>
                  <span className="text-lg font-semibold">
                    ${(priceCents / 100).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Notes (optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Add any special requests or notes..."
                  className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
                />
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-400">
                  <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => setIsOpen(false)}
                  className="flex-1 rounded-lg border border-neutral-200 px-4 py-2 font-medium hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-800"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReserve}
                  disabled={loading}
                  className="flex-1 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? 'Processing...' : 'Confirm'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
