import { useEffect, useState } from 'react'
import { fetchJSON } from '@/lib/api'

export interface FacilityCard {
  id: string
  name: string
  type: string
  image_url?: string
  indoor: boolean
  amenities: string[]
  hourly_rate_cents: number
}

export interface FacilityFilters {
  q: string
  type: string
  indoor: string
  amenities: string
  minPrice: string
  maxPrice: string
}

export function useFacilities() {
  const [items, setItems] = useState<FacilityCard[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<FacilityFilters>({
    q: '',
    type: '',
    indoor: '',
    amenities: '',
    minPrice: '',
    maxPrice: '',
  })

  useEffect(() => {
    const params = new URLSearchParams()
    if (filters.q) params.set('q', filters.q)
    if (filters.type) params.set('type', filters.type)
    if (filters.indoor) params.set('indoor', filters.indoor)
    if (filters.amenities) params.set('amenities', filters.amenities)
    if (filters.minPrice) params.set('minPrice', filters.minPrice)
    if (filters.maxPrice) params.set('maxPrice', filters.maxPrice)

    setLoading(true)
    fetchJSON(`/orgs/demo-org/portal/facilities?${params.toString()}`)
      .then((res) => {
        setItems(res.items || [])
        setTotal(res.total || 0)
      })
      .catch((err) => {
        console.error('Failed to fetch facilities:', err)
        setItems([])
        setTotal(0)
      })
      .finally(() => setLoading(false))
  }, [filters.q, filters.type, filters.indoor, filters.amenities, filters.minPrice, filters.maxPrice])

  return { items, total, filters, setFilters, loading }
}
