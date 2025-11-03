interface FacilityCardProps {
  facility: {
    id: string
    name: string
    type?: string
    description?: string
    address?: string
    image_url?: string
    hourly_rate_cents?: number
    reservable: boolean
  }
}

export function FacilityCard({ facility }: FacilityCardProps) {
  const formatPrice = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(cents / 100)
  }

  return (
    <div className="bg-white dark:bg-neutral-900 rounded-lg border border-gray-200 dark:border-neutral-800 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      {/* Image */}
      {facility.image_url && (
        <div className="aspect-video bg-gray-100 dark:bg-neutral-800">
          <img
            src={facility.image_url}
            alt={facility.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />
        </div>
      )}

      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
              {facility.name}
            </h3>
            {facility.type && (
              <span className="inline-block px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 rounded">
                {facility.type}
              </span>
            )}
          </div>
          {facility.reservable && (
            <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 rounded-full">
              Reservable
            </span>
          )}
        </div>

        {/* Description */}
        {facility.description && (
          <p className="text-sm text-gray-600 dark:text-neutral-300 mb-4 line-clamp-3">
            {facility.description}
          </p>
        )}

        {/* Address */}
        {facility.address && (
          <div className="flex items-start text-sm text-gray-600 dark:text-neutral-400 mb-4">
            <svg
              className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span className="flex-1">{facility.address}</span>
          </div>
        )}

        {/* Footer */}
        {facility.reservable && facility.hourly_rate_cents !== undefined && (
          <div className="pt-4 border-t border-gray-100 dark:border-neutral-800">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 dark:text-neutral-400">Starting at</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white">
                  {formatPrice(facility.hourly_rate_cents)}/hr
                </p>
              </div>
              <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                Reserve
              </button>
            </div>
          </div>
        )}

        {!facility.reservable && (
          <div className="pt-4 border-t border-gray-100 dark:border-neutral-800">
            <p className="text-sm text-gray-500 dark:text-neutral-400 italic">
              Contact staff for availability
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
