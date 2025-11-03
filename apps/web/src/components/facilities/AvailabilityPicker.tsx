import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { AvailabilityData } from '@/hooks/useAvailability'

interface AvailabilityPickerProps {
  loading: boolean
  availability: AvailabilityData | null
  onRangeChange: (range: { from: Date; to: Date }) => void
  selection: { start?: Date; end?: Date }
  onSelectionChange: (selection: { start?: Date; end?: Date }) => void
  rules: {
    min: number
    step: number
  }
}

export function AvailabilityPicker({
  loading,
  availability,
  onRangeChange,
  selection,
  onSelectionChange,
  rules,
}: AvailabilityPickerProps) {
  const [currentDate, setCurrentDate] = useState(new Date())

  const goToPreviousWeek = () => {
    const newDate = new Date(currentDate)
    newDate.setDate(newDate.getDate() - 7)
    setCurrentDate(newDate)

    const from = new Date(newDate)
    const to = new Date(newDate)
    to.setDate(to.getDate() + 7)
    onRangeChange({ from, to })
  }

  const goToNextWeek = () => {
    const newDate = new Date(currentDate)
    newDate.setDate(newDate.getDate() + 7)
    setCurrentDate(newDate)

    const from = new Date(newDate)
    const to = new Date(newDate)
    to.setDate(to.getDate() + 7)
    onRangeChange({ from, to })
  }

  const goToToday = () => {
    const today = new Date()
    setCurrentDate(today)

    const from = new Date(today)
    const to = new Date(today)
    to.setDate(to.getDate() + 7)
    onRangeChange({ from, to })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="text-sm text-neutral-500">Loading availability...</div>
      </div>
    )
  }

  if (!availability) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="text-sm text-neutral-500">Unable to load availability</div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={goToPreviousWeek}
          className="rounded-lg p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={goToToday}
            className="rounded-lg border border-neutral-200 px-3 py-1 text-sm font-medium hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-800"
          >
            Today
          </button>
          <span className="text-sm font-medium">
            {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
        </div>

        <button
          onClick={goToNextWeek}
          className="rounded-lg p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Simplified booking instructions */}
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-800/50">
        <h3 className="mb-2 font-semibold text-sm">How to Reserve</h3>
        <ol className="space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
          <li>1. Choose your start date and time below</li>
          <li>2. Choose your end date and time</li>
          <li>3. Minimum booking: {rules.min} minutes</li>
          <li>4. Time slots: {rules.step} minute increments</li>
        </ol>
      </div>

      {/* Date/Time Selection Form */}
      <div className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
        <div>
          <label className="block text-sm font-medium mb-2">Start Date & Time</label>
          <input
            type="datetime-local"
            value={selection.start?.toISOString().slice(0, 16) || ''}
            onChange={(e) => {
              const date = e.target.value ? new Date(e.target.value) : undefined
              onSelectionChange({ ...selection, start: date })
            }}
            className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">End Date & Time</label>
          <input
            type="datetime-local"
            value={selection.end?.toISOString().slice(0, 16) || ''}
            onChange={(e) => {
              const date = e.target.value ? new Date(e.target.value) : undefined
              onSelectionChange({ ...selection, end: date })
            }}
            className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
          />
        </div>
      </div>

      {/* Booked times (simplified display) */}
      {availability.booked.length > 0 && (
        <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
          <h3 className="mb-3 font-semibold text-sm">Already Booked</h3>
          <div className="space-y-2">
            {availability.booked.slice(0, 5).map((block, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-lg bg-red-50 px-3 py-2 text-sm dark:bg-red-900/20"
              >
                <span className="text-red-800 dark:text-red-400">
                  {new Date(block.start_ts).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                  {' → '}
                  {new Date(block.end_ts).toLocaleString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
            {availability.booked.length > 5 && (
              <div className="text-xs text-neutral-500">
                +{availability.booked.length - 5} more bookings
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
