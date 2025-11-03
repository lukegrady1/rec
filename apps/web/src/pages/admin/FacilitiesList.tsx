import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Building2, Plus, Edit, Copy, Power, PowerOff, Trash2, Search } from 'lucide-react'
import { api } from '@/lib/api'

interface FacilityItem {
  id: string
  name: string
  type: string
  indoor: boolean
  hourly_rate_cents: number
  active: boolean
  updated_at: string
}

export function FacilitiesList() {
  const navigate = useNavigate()
  const [items, setItems] = useState<FacilityItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    query: '',
    type: '',
    indoor: '',
    active: '',
  })

  useEffect(() => {
    fetchFacilities()
  }, [filters])

  const fetchFacilities = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (filters.query) params.set('query', filters.query)
      if (filters.type) params.set('type', filters.type)
      if (filters.indoor) params.set('indoor', filters.indoor)
      if (filters.active) params.set('active', filters.active)

      const response = await api.get(`/admin/facilities?${params.toString()}`)
      setItems(response.data.items || [])
      setTotal(response.data.total || 0)
    } catch (error) {
      console.error('Failed to fetch facilities:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleActivate = async (id: string) => {
    try {
      await api.post(`/admin/facilities/${id}/activate`)
      fetchFacilities()
    } catch (error) {
      console.error('Failed to activate facility:', error)
      alert('Failed to activate facility')
    }
  }

  const handleDeactivate = async (id: string) => {
    if (!confirm('Deactivate this facility? It will be hidden from public rental search.')) {
      return
    }
    try {
      await api.post(`/admin/facilities/${id}/deactivate`)
      fetchFacilities()
    } catch (error) {
      console.error('Failed to deactivate facility:', error)
      alert('Failed to deactivate facility')
    }
  }

  const handleDuplicate = async (id: string) => {
    try {
      const response = await api.post(`/admin/facilities/${id}/duplicate`)
      navigate(`/admin/facilities/${response.data.id}`)
    } catch (error) {
      console.error('Failed to duplicate facility:', error)
      alert('Failed to duplicate facility')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this facility? This will deactivate it.')) {
      return
    }
    try {
      await api.delete(`/admin/facilities/${id}`)
      fetchFacilities()
    } catch (error) {
      console.error('Failed to delete facility:', error)
      alert('Failed to delete facility')
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">Facilities</h1>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
              Manage reservable spaces for your organization
            </p>
          </div>
          <Link
            to="/admin/facilities/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Create Facility
          </Link>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-sm p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <input
                type="text"
                placeholder="Search name or address..."
                value={filters.query}
                onChange={(e) => setFilters({ ...filters, query: e.target.value })}
                className="w-full pl-10 pr-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
              />
            </div>

            {/* Type */}
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
            >
              <option value="">All Types</option>
              <option value="Room">Room</option>
              <option value="Gym">Gym</option>
              <option value="Field">Field</option>
              <option value="Court">Court</option>
              <option value="Other">Other</option>
            </select>

            {/* Indoor/Outdoor */}
            <select
              value={filters.indoor}
              onChange={(e) => setFilters({ ...filters, indoor: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
            >
              <option value="">Indoor & Outdoor</option>
              <option value="true">Indoor Only</option>
              <option value="false">Outdoor Only</option>
            </select>

            {/* Active */}
            <select
              value={filters.active}
              onChange={(e) => setFilters({ ...filters, active: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
            >
              <option value="">All Status</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </select>
          </div>
        </div>

        {/* Results count */}
        <div className="mb-4 text-sm text-neutral-600 dark:text-neutral-400">
          {loading ? 'Loading...' : `${total} facilities found`}
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-neutral-500">Loading...</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center">
              <Building2 className="h-12 w-12 mx-auto text-neutral-400 mb-4" />
              <h3 className="text-lg font-medium text-neutral-900 dark:text-white mb-2">
                No facilities yet
              </h3>
              <p className="text-neutral-600 dark:text-neutral-400 mb-4">
                Create your first facility to get started
              </p>
              <Link
                to="/admin/facilities/new"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Create Facility
              </Link>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-neutral-50 dark:bg-neutral-700/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                    Location
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                    Rate
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-700">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-neutral-900 dark:text-white">
                        {item.name}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-neutral-600 dark:text-neutral-400">{item.type}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-neutral-600 dark:text-neutral-400">
                        {item.indoor ? 'Indoor' : 'Outdoor'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-neutral-600 dark:text-neutral-400">
                        ${(item.hourly_rate_cents / 100).toFixed(2)}/hr
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                          item.active
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                            : 'bg-neutral-100 text-neutral-800 dark:bg-neutral-700 dark:text-neutral-400'
                        }`}
                      >
                        {item.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => navigate(`/admin/facilities/${item.id}`)}
                          className="text-blue-600 hover:text-blue-700 dark:text-blue-400"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDuplicate(item.id)}
                          className="text-neutral-600 hover:text-neutral-700 dark:text-neutral-400"
                          title="Duplicate"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        {item.active ? (
                          <button
                            onClick={() => handleDeactivate(item.id)}
                            className="text-orange-600 hover:text-orange-700 dark:text-orange-400"
                            title="Deactivate"
                          >
                            <PowerOff className="h-4 w-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleActivate(item.id)}
                            className="text-green-600 hover:text-green-700 dark:text-green-400"
                            title="Activate"
                          >
                            <Power className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="text-red-600 hover:text-red-700 dark:text-red-400"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
