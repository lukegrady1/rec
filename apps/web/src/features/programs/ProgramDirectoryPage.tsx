import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Filter } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ProgramCard } from './ProgramCard'
import { usePrograms } from './api'
import { AppLayout } from '@/components/AppLayout'

export function ProgramDirectoryPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchTerm, setSearchTerm] = useState('')

  // Get orgSlug from URL or context (for now, using a placeholder)
  const orgSlug = 'demo-org' // TODO: Get from context or route

  const season = searchParams.get('season') || undefined
  const sportType = searchParams.get('sport_type') || undefined
  const page = parseInt(searchParams.get('page') || '1')

  const { data, isLoading, error } = usePrograms(orgSlug, {
    page,
    limit: 12,
    season,
    sport_type: sportType,
    active: true,
  })

  const programs = data?.data || []
  const meta = data?.meta

  // Extract unique seasons and sport types for filters
  const uniqueSeasons = Array.from(new Set(programs.map(p => p.season).filter(Boolean)))
  const uniqueSportTypes = Array.from(new Set(programs.map(p => p.sport_type).filter(Boolean)))

  const handleFilterChange = (key: string, value: string | null) => {
    const newParams = new URLSearchParams(searchParams)
    if (value) {
      newParams.set(key, value)
    } else {
      newParams.delete(key)
    }
    newParams.set('page', '1') // Reset to first page
    setSearchParams(newParams)
  }

  const clearFilters = () => {
    setSearchParams({})
    setSearchTerm('')
  }

  const filteredPrograms = programs.filter(program => {
    if (!searchTerm) return true
    const term = searchTerm.toLowerCase()
    return (
      program.title.toLowerCase().includes(term) ||
      program.description?.toLowerCase().includes(term) ||
      program.sport_type?.toLowerCase().includes(term)
    )
  })

  const activeFiltersCount = [season, sportType].filter(Boolean).length

  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Program Directory
          </h1>
          <p className="text-gray-600">
            Browse and register for recreation programs
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          {/* Search Bar */}
          <div className="flex gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                type="text"
                placeholder="Search programs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            {activeFiltersCount > 0 && (
              <Button variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-4">
            {/* Season Filter */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Season
              </label>
              <div className="flex flex-wrap gap-2">
                {uniqueSeasons.map((s) => (
                  <Badge
                    key={s}
                    variant={season === s ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => handleFilterChange('season', season === s ? null : s)}
                  >
                    {s}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Sport Type Filter */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Sport
              </label>
              <div className="flex flex-wrap gap-2">
                {uniqueSportTypes.map((st) => (
                  <Badge
                    key={st}
                    variant={sportType === st ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => handleFilterChange('sport_type', sportType === st ? null : st)}
                  >
                    {st}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Active Filters Display */}
          {activeFiltersCount > 0 && (
            <div className="mt-4 pt-4 border-t flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-600">
                {activeFiltersCount} filter{activeFiltersCount > 1 ? 's' : ''} applied
              </span>
            </div>
          )}
        </div>

        {/* Results */}
        {isLoading && (
          <div className="text-center py-12">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
            <p className="mt-4 text-gray-600">Loading programs...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
            <p className="font-medium">Error loading programs</p>
            <p className="text-sm mt-1">Please try again later</p>
          </div>
        )}

        {!isLoading && !error && filteredPrograms.length === 0 && (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
              <Search className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No programs found
            </h3>
            <p className="text-gray-600 mb-4">
              Try adjusting your search or filters
            </p>
            <Button variant="outline" onClick={clearFilters}>
              Clear all filters
            </Button>
          </div>
        )}

        {!isLoading && !error && filteredPrograms.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {filteredPrograms.map((program) => (
                <ProgramCard
                  key={program.id}
                  program={program}
                  orgSlug={orgSlug}
                />
              ))}
            </div>

            {/* Pagination */}
            {meta && meta.total_pages > 1 && (
              <div className="flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => handleFilterChange('page', (page - 1).toString())}
                >
                  Previous
                </Button>
                <span className="text-sm text-gray-600">
                  Page {page} of {meta.total_pages}
                </span>
                <Button
                  variant="outline"
                  disabled={page >= meta.total_pages}
                  onClick={() => handleFilterChange('page', (page + 1).toString())}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>
      </div>
    </AppLayout>
  )
}
