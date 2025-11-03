import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { useState } from 'react'

function initialMonthRange(d: Date) {
  const from = new Date(d.getFullYear(), d.getMonth(), 1)
  const to = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59)
  return { from, to }
}

export function CalendarToolbar({
  range,
  onRangeChange,
  filters,
  onFiltersChange,
}: {
  range: { from: Date; to: Date }
  onRangeChange: (r: { from: Date; to: Date }) => void
  filters: { q: string; category: string; location: string }
  onFiltersChange: (f: any) => void
}) {
  const [localQ, setLocalQ] = useState(filters.q)

  function goToday() {
    const now = new Date()
    onRangeChange(initialMonthRange(now))
  }
  function goPrev() {
    const from = new Date(range.from)
    from.setMonth(from.getMonth() - 1)
    onRangeChange(initialMonthRange(from))
  }
  function goNext() {
    const from = new Date(range.from)
    from.setMonth(from.getMonth() + 1)
    onRangeChange(initialMonthRange(from))
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white px-3 py-2 shadow-sm dark:bg-neutral-900 dark:border-neutral-800">
      <div className="flex items-center gap-2">
        <button
          onClick={goPrev}
          className="rounded-lg border border-gray-300 p-1.5 hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800 transition-colors"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          onClick={goToday}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800 transition-colors"
        >
          Today
        </button>
        <button
          onClick={goNext}
          className="rounded-lg border border-gray-300 p-1.5 hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800 transition-colors"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <input
            value={localQ}
            onChange={(e) => setLocalQ(e.target.value)}
            onBlur={() => onFiltersChange({ ...filters, q: localQ })}
            onKeyDown={(e) => e.key === 'Enter' && onFiltersChange({ ...filters, q: localQ })}
            placeholder="Search events"
            className="w-52 rounded-xl border border-gray-300 pl-8 pr-3 py-1.5 text-sm dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
          />
          <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 opacity-60" />
        </div>

        <select
          value={filters.category}
          onChange={(e) => onFiltersChange({ ...filters, category: e.target.value })}
          className="rounded-xl border border-gray-300 px-3 py-1.5 text-sm dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
        >
          <option value="">All categories</option>
          <option>Community</option>
          <option>Sports</option>
          <option>Youth</option>
          <option>Senior</option>
        </select>

        <input
          value={filters.location}
          onChange={(e) => onFiltersChange({ ...filters, location: e.target.value })}
          className="w-40 rounded-xl border border-gray-300 px-3 py-1.5 text-sm dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
          placeholder="Location"
        />
      </div>
    </div>
  )
}
