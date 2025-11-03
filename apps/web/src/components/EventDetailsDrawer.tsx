import { X, MapPin, CalendarClock, Users } from 'lucide-react'

export function EventDetailsDrawer({
  event,
  onClose,
}: {
  event: any | null
  onClose: () => void
}) {
  if (!event) return null

  const start = formatDT(event.start)
  const end = formatDT(event.end)
  const timeRange = end ? `${start} — ${end}` : start

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside className="absolute right-0 top-0 h-full w-full max-w-md overflow-auto bg-white p-4 shadow-xl dark:bg-neutral-900">
        <div className="mb-3 flex items-start justify-between">
          <h2 className="text-lg font-semibold leading-tight text-gray-900 dark:text-white">{event.title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {event.raw?.image_url && (
          <img src={event.raw.image_url} alt="" className="mb-3 w-full rounded-xl object-cover" />
        )}

        <div className="space-y-2 text-sm text-gray-700 dark:text-neutral-300">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4" />
            <span>{timeRange}</span>
          </div>
          {event.location && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              <span>{event.location}</span>
            </div>
          )}
          {typeof event.raw?.spots_remaining === 'number' && (
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span>{event.raw.spots_remaining} spots remaining</span>
            </div>
          )}
        </div>

        {event.raw?.description && (
          <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-neutral-700 dark:text-neutral-300">
            {event.raw.description}
          </p>
        )}

        {/* Optional RSVP button (if backend supports it) */}
        {event.raw?.requires_rsvp && (
          <button
            className="mt-4 w-full rounded-xl bg-gray-900 px-4 py-2 text-white hover:opacity-90 dark:bg-white dark:text-black transition-opacity"
            onClick={() => window.location.assign(`/events/${event.id}`)}
          >
            RSVP / Details
          </button>
        )}
      </aside>
    </div>
  )
}

function formatDT(d: Date) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(d)
}
