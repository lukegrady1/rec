import { Calendar, dateFnsLocalizer, View, Views } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay } from 'date-fns'
import enUS from 'date-fns/locale/en-US'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import '@/styles/calendar.css'
import { useState, useMemo } from 'react'
import { EventDetailsDrawer } from './EventDetailsDrawer'
import { CATEGORY_STYLES } from '@/lib/calendarStyles'

const locales = { 'en-US': enUS }
const localizer = dateFnsLocalizer({ format, parse, startOfWeek, getDay, locales })

type CalEvent = {
  id: string
  title: string
  start: Date
  end: Date
  allDay?: boolean
  category?: string
  location?: string
  raw?: any
}

export function CalendarView({
  events,
  range,
  onRangeChange,
  loading,
}: {
  events: CalEvent[]
  range: { from: Date; to: Date }
  onRangeChange: (r: { from: Date; to: Date }) => void
  loading: boolean
}) {
  const [selected, setSelected] = useState<CalEvent | null>(null)
  const [view, setView] = useState<View>(Views.MONTH)
  const defaultDate = useMemo(() => range.from, [range])

  function handleNavigate(date: Date) {
    // compute new range based on current view
    const next = computeRange(date, view)
    onRangeChange(next)
  }

  function handleView(v: View) {
    setView(v)
    const next = computeRange(defaultDate, v)
    onRangeChange(next)
  }

  function handleSelectEvent(event: CalEvent) {
    setSelected(event)
  }

  return (
    <>
      <Calendar
        localizer={localizer}
        events={events}
        startAccessor="start"
        endAccessor="end"
        views={[Views.MONTH, Views.WEEK, Views.DAY]}
        view={view}
        onView={handleView}
        date={defaultDate}
        onNavigate={handleNavigate}
        popup
        selectable={false}
        onSelectEvent={handleSelectEvent}
        tooltipAccessor={(e) => `${e.title}${e.location ? ' — ' + e.location : ''}`}
        components={{
          event: ({ event }) => <EventCell event={event as CalEvent} />,
        }}
        className={loading ? 'opacity-70 pointer-events-none' : ''}
        style={{ height: 600 }}
      />

      <EventDetailsDrawer event={selected} onClose={() => setSelected(null)} />
    </>
  )

  function EventCell({ event }: { event: CalEvent }) {
    const style = CATEGORY_STYLES[event.category || 'Default']
    return (
      <div
        className={`w-full rounded-md border px-1 py-0.5 text-left text-xs ${style.bg} ${style.text} ${style.border} cursor-pointer hover:opacity-80 transition-opacity`}
        title={event.title}
      >
        <div className="line-clamp-1">{event.title}</div>
        {event.location && <div className="line-clamp-1 opacity-80">{event.location}</div>}
      </div>
    )
  }
}

function computeRange(date: Date, view: View) {
  if (view === Views.WEEK) {
    const start = startOfWeek(date, { weekStartsOn: 0 })
    const to = new Date(start)
    to.setDate(to.getDate() + 6)
    to.setHours(23, 59, 59, 999)
    return { from: start, to }
  }
  if (view === Views.DAY) {
    const from = new Date(date)
    from.setHours(0, 0, 0, 0)
    const to = new Date(date)
    to.setHours(23, 59, 59, 999)
    return { from, to }
  }
  // month
  const from = new Date(date.getFullYear(), date.getMonth(), 1)
  const to = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999)
  return { from, to }
}
