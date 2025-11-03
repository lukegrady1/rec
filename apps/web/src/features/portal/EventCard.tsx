import { useState } from 'react'
import axios from 'axios'

interface EventCardProps {
  event: {
    id: string
    title: string
    description?: string
    start_ts: string
    end_ts?: string
    location?: string
    image_url?: string
    capacity?: number
    requires_rsvp: boolean
    current_rsvps: number
    user_has_rsvped: boolean
  }
  orgSlug: string
  onRSVP?: () => void
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'

export function EventCard({ event, orgSlug, onRSVP }: EventCardProps) {
  const [isRSVPing, setIsRSVPing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isFull = event.capacity && event.current_rsvps >= event.capacity
  const spotsLeft = event.capacity ? event.capacity - event.current_rsvps : null

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date)
  }

  const handleRSVP = async () => {
    if (event.user_has_rsvped || isFull) return

    setIsRSVPing(true)
    setError(null)

    try {
      const token = localStorage.getItem('access_token')
      if (!token) {
        throw new Error('Not authenticated')
      }

      await axios.post(
        `${API_BASE_URL}/orgs/${orgSlug}/portal/events/${event.id}/rsvp`,
        { attendee_count: 1 },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (onRSVP) {
        onRSVP()
      }
    } catch (err: any) {
      console.error('RSVP failed:', err)
      setError(err.response?.data?.message || 'Failed to RSVP')
    } finally {
      setIsRSVPing(false)
    }
  }

  return (
    <div className="bg-white dark:bg-neutral-900 rounded-lg border border-gray-200 dark:border-neutral-800 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      {/* Image */}
      {event.image_url && (
        <div className="aspect-video bg-gray-100 dark:bg-neutral-800">
          <img
            src={event.image_url}
            alt={event.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />
        </div>
      )}

      <div className="p-6">
        {/* Header */}
        <div className="mb-3">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {event.title}
          </h3>
          <div className="flex items-center text-sm text-gray-600 dark:text-neutral-400">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            {formatDate(event.start_ts)}
          </div>
          {event.location && (
            <div className="flex items-center text-sm text-gray-600 dark:text-neutral-400 mt-1">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              {event.location}
            </div>
          )}
        </div>

        {/* Description */}
        {event.description && (
          <p className="text-sm text-gray-600 dark:text-neutral-300 mb-4 line-clamp-2">
            {event.description}
          </p>
        )}

        {/* RSVP Info */}
        {event.requires_rsvp && (
          <div className="mb-4">
            {spotsLeft !== null && (
              <p
                className={`text-sm ${
                  isFull
                    ? 'text-red-600 dark:text-red-400 font-medium'
                    : spotsLeft <= 10
                    ? 'text-orange-600 dark:text-orange-400'
                    : 'text-gray-600 dark:text-neutral-400'
                }`}
              >
                {isFull ? 'Event is full' : `${spotsLeft} spots remaining`}
              </p>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-3 p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded text-sm text-red-700 dark:text-red-400">
            {error}
          </div>
        )}

        {/* Footer */}
        {event.requires_rsvp && (
          <div className="pt-4 border-t border-gray-100 dark:border-neutral-800">
            {event.user_has_rsvped ? (
              <div className="flex items-center text-green-600 dark:text-green-400 text-sm font-medium">
                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                You're attending
              </div>
            ) : (
              <button
                onClick={handleRSVP}
                disabled={isRSVPing || isFull}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isRSVPing ? 'RSVPing...' : isFull ? 'Full' : 'RSVP'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
