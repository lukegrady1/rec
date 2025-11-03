import { Search } from 'lucide-react'
import type { FacilityFilters as Filters } from '@/hooks/useFacilities'

interface FacilityFiltersProps {
  value: Filters
  onChange: (filters: Filters) => void
}

export function FacilityFilters({ value, onChange }: FacilityFiltersProps) {
  return (
    <div className="flex flex-wrap gap-3">
      {/* Search */}
      <div className="flex-1 min-w-[200px]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Search facilities..."
            value={value.q}
            onChange={(e) => onChange({ ...value, q: e.target.value })}
            className="w-full rounded-lg border border-neutral-200 bg-white pl-10 pr-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
          />
        </div>
      </div>

      {/* Type */}
      <select
        value={value.type}
        onChange={(e) => onChange({ ...value, type: e.target.value })}
        className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <option value="">All types</option>
        <option value="Room">Room</option>
        <option value="Gym">Gym</option>
        <option value="Field">Field</option>
        <option value="Court">Court</option>
        <option value="Other">Other</option>
      </select>

      {/* Indoor/Outdoor */}
      <select
        value={value.indoor}
        onChange={(e) => onChange({ ...value, indoor: e.target.value })}
        className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <option value="">Indoor & Outdoor</option>
        <option value="true">Indoor only</option>
        <option value="false">Outdoor only</option>
      </select>

      {/* Price Range */}
      <div className="flex items-center gap-2">
        <input
          type="number"
          placeholder="Min $"
          value={value.minPrice}
          onChange={(e) => onChange({ ...value, minPrice: e.target.value })}
          className="w-24 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
        />
        <span className="text-neutral-400">—</span>
        <input
          type="number"
          placeholder="Max $"
          value={value.maxPrice}
          onChange={(e) => onChange({ ...value, maxPrice: e.target.value })}
          className="w-24 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-800 dark:bg-neutral-900"
        />
      </div>
    </div>
  )
}
