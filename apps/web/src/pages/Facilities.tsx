import { AppLayout } from '@/components/AppLayout'
import { FacilityCard } from '@/components/facilities/FacilityCard'
import { FacilityFilters } from '@/components/facilities/FacilityFilters'
import { useFacilities } from '@/hooks/useFacilities'

export function Facilities() {
  const { items, total, filters, setFilters, loading } = useFacilities()

  return (
    <AppLayout>
      <div className="mx-auto max-w-7xl px-4 py-6">
        {/* Header */}
        <header className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Facility Rentals</h1>
          <p className="mt-2 text-neutral-600 dark:text-neutral-400">
            Reserve rooms, gyms, fields, and courts for your events
          </p>
        </header>

        {/* Filters */}
        <div className="mb-6">
          <FacilityFilters value={filters} onChange={setFilters} />
        </div>

        {/* Results count */}
        <div className="mb-4 text-sm text-neutral-500 dark:text-neutral-400">
          {loading ? 'Loading...' : `${total} ${total === 1 ? 'facility' : 'facilities'} available`}
        </div>

        {/* Grid */}
        <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            // Loading skeletons
            Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="aspect-video w-full rounded-t-xl bg-neutral-200 dark:bg-neutral-800" />
                <div className="p-4 space-y-3">
                  <div className="h-5 bg-neutral-200 rounded dark:bg-neutral-800" />
                  <div className="h-4 bg-neutral-200 rounded w-2/3 dark:bg-neutral-800" />
                  <div className="h-4 bg-neutral-200 rounded w-1/2 dark:bg-neutral-800" />
                </div>
              </div>
            ))
          ) : items.length === 0 ? (
            <div className="col-span-full rounded-xl border border-neutral-200 bg-white p-12 text-center dark:border-neutral-800 dark:bg-neutral-900">
              <h3 className="mb-2 text-lg font-semibold">No facilities found</h3>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                Try adjusting your filters to see more results
              </p>
            </div>
          ) : (
            items.map((facility) => (
              <FacilityCard key={facility.id} facility={facility} />
            ))
          )}
        </section>
      </div>
    </AppLayout>
  )
}
