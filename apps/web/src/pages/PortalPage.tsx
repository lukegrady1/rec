import { useState, useEffect } from 'react'
import { Routes, Route, Navigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { useFamily } from '@/hooks/useFamily'
import { AppLayout } from '@/components/AppLayout'
import { FiltersBar } from '@/features/portal/FiltersBar'
import { ProgramCard } from '@/features/portal/ProgramCard'
import { EventCard } from '@/features/portal/EventCard'
import { FacilityCard } from '@/features/portal/FacilityCard'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'

interface PortalSummary {
  programs_count: number
  events_count: number
  facilities_count: number
}

export function PortalPage() {
  // Assuming we're using a hardcoded org slug for now
  // In production, this would come from subdomain or context
  const orgSlug = 'sterling' // TODO: Get from subdomain/context

  return (
    <AppLayout>
      <div className="flex flex-col h-full overflow-hidden">
        <Routes>
          <Route index element={<OverviewTab orgSlug={orgSlug} />} />
          <Route path="programs" element={<ProgramsTab orgSlug={orgSlug} />} />
          <Route path="events" element={<EventsTab orgSlug={orgSlug} />} />
          <Route path="facilities" element={<FacilitiesTab orgSlug={orgSlug} />} />
          <Route path="*" element={<Navigate to="/portal" replace />} />
        </Routes>
      </div>
    </AppLayout>
  )
}

function OverviewTab({ orgSlug }: { orgSlug: string }) {
  const [summary, setSummary] = useState<PortalSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const token = localStorage.getItem('access_token')
        const response = await axios.get(`${API_BASE_URL}/orgs/${orgSlug}/portal/summary`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        setSummary(response.data)
      } catch (err) {
        console.error('Failed to fetch summary:', err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchSummary()
  }, [orgSlug])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">Welcome to the Portal</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-neutral-900 rounded-lg border border-gray-200 dark:border-neutral-800 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-neutral-400">Programs</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                {summary?.programs_count || 0}
              </p>
            </div>
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <svg className="w-8 h-8 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 rounded-lg border border-gray-200 dark:border-neutral-800 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-neutral-400">Events</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                {summary?.events_count || 0}
              </p>
            </div>
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 rounded-lg border border-gray-200 dark:border-neutral-800 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-neutral-400">Facilities</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                {summary?.facilities_count || 0}
              </p>
            </div>
            <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <svg className="w-8 h-8 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function ProgramsTab({ orgSlug }: { orgSlug: string }) {
  const [programs, setPrograms] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [seasonFilter, setSeasonFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const { children, activeChildId, setActiveChild } = useFamily(orgSlug)

  useEffect(() => {
    const fetchPrograms = async () => {
      setIsLoading(true)
      try {
        const token = localStorage.getItem('access_token')
        const params = new URLSearchParams({
          page: page.toString(),
          limit: '12',
        })

        if (searchQuery) params.append('q', searchQuery)
        if (seasonFilter) params.append('season', seasonFilter)
        if (activeChildId) params.append('eligibleFor', activeChildId)

        const response = await axios.get(
          `${API_BASE_URL}/orgs/${orgSlug}/portal/programs?${params}`,
          { headers: { Authorization: `Bearer ${token}` } }
        )

        setPrograms(response.data.items || [])
        setTotalPages(response.data.total_pages || 1)
      } catch (err) {
        console.error('Failed to fetch programs:', err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchPrograms()
  }, [orgSlug, searchQuery, seasonFilter, activeChildId, page])

  return (
    <div className="flex flex-col h-full">
      <FiltersBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        seasonFilter={seasonFilter}
        onSeasonChange={setSeasonFilter}
        children={children}
        activeChildId={activeChildId}
        onChildChange={setActiveChild}
        availableSeasons={['Spring 2025', 'Summer 2025', 'Fall 2025']}
      />

      <div className="flex-1 overflow-y-auto p-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Programs</h1>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : programs.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 dark:text-neutral-400">No programs found.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {programs.map((program) => (
                <ProgramCard key={program.id} program={program} orgSlug={orgSlug} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 border border-gray-300 dark:border-neutral-700 rounded-lg disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-neutral-800"
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-gray-700 dark:text-neutral-300">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 border border-gray-300 dark:border-neutral-700 rounded-lg disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-neutral-800"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function EventsTab({ orgSlug }: { orgSlug: string }) {
  const [events, setEvents] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchEvents = async () => {
    setIsLoading(true)
    try {
      const token = localStorage.getItem('access_token')
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '12',
        upcoming: 'true',
      })

      if (searchQuery) params.append('q', searchQuery)

      const response = await axios.get(
        `${API_BASE_URL}/orgs/${orgSlug}/portal/events?${params}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      setEvents(response.data.items || [])
      setTotalPages(response.data.total_pages || 1)
    } catch (err) {
      console.error('Failed to fetch events:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchEvents()
  }, [orgSlug, searchQuery, page])

  return (
    <div className="flex flex-col h-full">
      <FiltersBar searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <div className="flex-1 overflow-y-auto p-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Community Events</h1>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 dark:text-neutral-400">No upcoming events.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event) => (
                <EventCard key={event.id} event={event} orgSlug={orgSlug} onRSVP={fetchEvents} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 border border-gray-300 dark:border-neutral-700 rounded-lg disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-neutral-800"
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-gray-700 dark:text-neutral-300">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 border border-gray-300 dark:border-neutral-700 rounded-lg disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-neutral-800"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function FacilitiesTab({ orgSlug }: { orgSlug: string }) {
  const [facilities, setFacilities] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    const fetchFacilities = async () => {
      setIsLoading(true)
      try {
        const token = localStorage.getItem('access_token')
        const params = new URLSearchParams({
          page: page.toString(),
          limit: '12',
        })

        if (searchQuery) params.append('q', searchQuery)
        if (typeFilter) params.append('type', typeFilter)

        const response = await axios.get(
          `${API_BASE_URL}/orgs/${orgSlug}/portal/facilities?${params}`,
          { headers: { Authorization: `Bearer ${token}` } }
        )

        setFacilities(response.data.items || [])
        setTotalPages(response.data.total_pages || 1)
      } catch (err) {
        console.error('Failed to fetch facilities:', err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchFacilities()
  }, [orgSlug, searchQuery, typeFilter, page])

  return (
    <div className="flex flex-col h-full">
      <FiltersBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        typeFilter={typeFilter}
        onTypeChange={setTypeFilter}
        availableTypes={['Field', 'Court', 'Gym', 'Room', 'Pool']}
      />

      <div className="flex-1 overflow-y-auto p-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Facilities</h1>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : facilities.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 dark:text-neutral-400">No facilities found.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {facilities.map((facility) => (
                <FacilityCard key={facility.id} facility={facility} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 border border-gray-300 dark:border-neutral-700 rounded-lg disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-neutral-800"
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-gray-700 dark:text-neutral-300">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 border border-gray-300 dark:border-neutral-700 rounded-lg disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-neutral-800"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
