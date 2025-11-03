import { Link } from 'react-router-dom'
import { MapPin, Users, DollarSign } from 'lucide-react'
import type { FacilityCard as FacilityCardType } from '@/hooks/useFacilities'

interface FacilityCardProps {
  facility: FacilityCardType
}

export function FacilityCard({ facility }: FacilityCardProps) {
  const pricePerHour = (facility.hourly_rate_cents / 100).toFixed(2)

  return (
    <Link
      to={`/rentals/${facility.id}`}
      className="group block rounded-xl border border-neutral-200 bg-white shadow-sm transition-all hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900"
    >
      {/* Image */}
      <div className="aspect-video w-full overflow-hidden rounded-t-xl bg-neutral-100 dark:bg-neutral-800">
        {facility.image_url ? (
          <img
            src={facility.image_url}
            alt={facility.name}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <MapPin className="h-12 w-12 text-neutral-300 dark:text-neutral-700" />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="mb-2 flex items-start justify-between">
          <div>
            <h3 className="font-semibold text-lg group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              {facility.name}
            </h3>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              {facility.type} • {facility.indoor ? 'Indoor' : 'Outdoor'}
            </p>
          </div>
        </div>

        {/* Amenities */}
        {facility.amenities && facility.amenities.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1">
            {facility.amenities.slice(0, 3).map((amenity) => (
              <span
                key={amenity}
                className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
              >
                {amenity}
              </span>
            ))}
            {facility.amenities.length > 3 && (
              <span className="inline-flex items-center rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">
                +{facility.amenities.length - 3} more
              </span>
            )}
          </div>
        )}

        {/* Price */}
        <div className="flex items-center gap-1 text-lg font-semibold">
          <DollarSign className="h-4 w-4" />
          {pricePerHour}
          <span className="text-sm font-normal text-neutral-500">/hour</span>
        </div>
      </div>
    </Link>
  )
}
