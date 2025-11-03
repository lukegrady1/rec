import { useState, useEffect, useCallback } from 'react'
import { Child } from '@/hooks/useFamily'

interface FiltersBarProps {
  searchQuery: string
  onSearchChange: (query: string) => void
  seasonFilter?: string
  onSeasonChange?: (season: string) => void
  typeFilter?: string
  onTypeChange?: (type: string) => void
  children?: Child[]
  activeChildId?: string | null
  onChildChange?: (childId: string | null) => void
  availableSeasons?: string[]
  availableTypes?: string[]
}

export function FiltersBar({
  searchQuery,
  onSearchChange,
  seasonFilter,
  onSeasonChange,
  typeFilter,
  onTypeChange,
  children,
  activeChildId,
  onChildChange,
  availableSeasons = [],
  availableTypes = [],
}: FiltersBarProps) {
  const [localQuery, setLocalQuery] = useState(searchQuery)

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      onSearchChange(localQuery)
    }, 300)

    return () => clearTimeout(timer)
  }, [localQuery, onSearchChange])

  // Sync with external changes
  useEffect(() => {
    setLocalQuery(searchQuery)
  }, [searchQuery])

  return (
    <div className="bg-white dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-800 p-4">
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search Input */}
        <div className="flex-1 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg
              className="h-5 w-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <input
            type="text"
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            placeholder="Search..."
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-neutral-700 rounded-lg bg-white dark:bg-neutral-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          {localQuery && (
            <button
              onClick={() => setLocalQuery('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
            >
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          )}
        </div>

        {/* Season Filter */}
        {onSeasonChange && availableSeasons.length > 0 && (
          <select
            value={seasonFilter || ''}
            onChange={(e) => onSeasonChange(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-neutral-700 rounded-lg bg-white dark:bg-neutral-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">All Seasons</option>
            {availableSeasons.map((season) => (
              <option key={season} value={season}>
                {season}
              </option>
            ))}
          </select>
        )}

        {/* Type Filter */}
        {onTypeChange && availableTypes.length > 0 && (
          <select
            value={typeFilter || ''}
            onChange={(e) => onTypeChange(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-neutral-700 rounded-lg bg-white dark:bg-neutral-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">All Types</option>
            {availableTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        )}

        {/* Child Picker */}
        {onChildChange && children && children.length > 0 && (
          <select
            value={activeChildId || ''}
            onChange={(e) => onChildChange(e.target.value || null)}
            className="px-3 py-2 border border-gray-300 dark:border-neutral-700 rounded-lg bg-white dark:bg-neutral-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">All Children</option>
            {children.map((child) => (
              <option key={child.id} value={child.id}>
                {child.first_name} {child.last_name} ({child.age}y)
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  )
}
