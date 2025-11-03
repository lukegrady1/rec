import { Link } from 'react-router-dom'

interface ProgramCardProps {
  program: {
    id: string
    title: string
    description?: string
    season?: string
    min_age?: number
    max_age?: number
    capacity?: number
    price_cents: number
    active_registrations: number
    is_eligible?: boolean
  }
  orgSlug: string
}

export function ProgramCard({ program, orgSlug }: ProgramCardProps) {
  const isFull = program.capacity && program.active_registrations >= program.capacity
  const spotsLeft = program.capacity ? program.capacity - program.active_registrations : null

  const formatPrice = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(cents / 100)
  }

  const getAgeRange = () => {
    if (!program.min_age && !program.max_age) return null
    if (program.min_age && program.max_age) return `Ages ${program.min_age}-${program.max_age}`
    if (program.min_age) return `Ages ${program.min_age}+`
    if (program.max_age) return `Ages up to ${program.max_age}`
    return null
  }

  return (
    <div className="bg-white dark:bg-neutral-900 rounded-lg border border-gray-200 dark:border-neutral-800 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
              {program.title}
            </h3>
            {program.season && (
              <p className="text-sm text-gray-500 dark:text-neutral-400">{program.season}</p>
            )}
          </div>
          {program.is_eligible !== undefined && (
            <span
              className={`px-2 py-1 text-xs font-medium rounded-full ${
                program.is_eligible
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                  : 'bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-neutral-400'
              }`}
            >
              {program.is_eligible ? 'Eligible' : 'Not Eligible'}
            </span>
          )}
        </div>

        {/* Description */}
        {program.description && (
          <p className="text-sm text-gray-600 dark:text-neutral-300 mb-4 line-clamp-2">
            {program.description}
          </p>
        )}

        {/* Details */}
        <div className="space-y-2 mb-4">
          {getAgeRange() && (
            <div className="flex items-center text-sm text-gray-600 dark:text-neutral-400">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              {getAgeRange()}
            </div>
          )}

          {spotsLeft !== null && (
            <div className="flex items-center text-sm">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                />
              </svg>
              <span
                className={
                  isFull
                    ? 'text-red-600 dark:text-red-400 font-medium'
                    : spotsLeft <= 5
                    ? 'text-orange-600 dark:text-orange-400 font-medium'
                    : 'text-gray-600 dark:text-neutral-400'
                }
              >
                {isFull ? 'Full' : `${spotsLeft} spots left`}
              </span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-neutral-800">
          <span className="text-xl font-bold text-gray-900 dark:text-white">
            {formatPrice(program.price_cents)}
          </span>
          <Link
            to={`/${orgSlug}/programs/${program.id}`}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  )
}
