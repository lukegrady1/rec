import { AppLayout } from '@/components/AppLayout'
import { CalendarView } from '@/components/CalendarView'
import { CalendarToolbar } from '@/components/CalendarToolbar'
import { Legend } from '@/components/Legend'
import { useEvents } from '@/hooks/useEvents'
import { useMemo, useState } from 'react'

function initialMonthRange(d: Date) {
  const from = new Date(d.getFullYear(), d.getMonth(), 1)
  const to = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59)
  return { from, to }
}

export function EventsPage() {
  const [range, setRange] = useState<{ from: Date; to: Date }>(() => initialMonthRange(new Date()))
  const [filters, setFilters] = useState({ q: '', category: '', location: '' })
  const { events, loading, error } = useEvents(range, filters)

  const header = useMemo(() => {
    const opts: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' }
    return new Intl.DateTimeFormat(undefined, opts).format(range.from)
  }, [range])

  return (
    <AppLayout>
      <div className="mx-auto max-w-7xl px-4 py-4">
        <header className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
              Community Events
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              {header} — Tap an event for details
            </p>
          </div>
          <Legend />
        </header>

        <CalendarToolbar
          range={range}
          onRangeChange={setRange}
          filters={filters}
          onFiltersChange={setFilters}
        />

        <section
          aria-busy={loading}
          aria-live="polite"
          className="mt-3 rounded-2xl border border-gray-200 bg-white p-2 shadow-sm dark:bg-neutral-900 dark:border-neutral-800"
        >
          {events.length === 0 && !loading && !error && (
            <div className="flex h-64 items-center justify-center">
              <div className="text-center">
                <p className="text-lg font-medium text-neutral-600 dark:text-neutral-400">
                  No events found
                </p>
                <p className="text-sm text-neutral-500 dark:text-neutral-500">
                  Try adjusting your filters or check back later
                </p>
              </div>
            </div>
          )}

          {(events.length > 0 || loading) && (
            <CalendarView
              events={events}
              range={range}
              onRangeChange={setRange}
              loading={loading}
            />
          )}

          {error && (
            <p className="p-3 text-sm text-red-600 dark:text-red-300">Failed to load events.</p>
          )}
        </section>
      </div>
    </AppLayout>
  )
}
