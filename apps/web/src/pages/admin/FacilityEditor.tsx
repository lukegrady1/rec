import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Save, X, Building2 } from 'lucide-react'
import { api } from '@/lib/api'

interface FacilityFormData {
  name: string
  type: string
  description: string
  address: string
  image_urls: string[]
  surface_type: string
  indoor: boolean
  amenities: string[]
  hourly_rate_cents: number
  min_booking_minutes: number
  booking_increment: number
  buffer_before_min: number
  buffer_after_min: number
  open_hours_json: OpenHoursJson
  max_advance_days: number
  cancellation_policy: string
  active: boolean
}

interface OpenHoursJson {
  timezone: string
  weekly: {
    [key: string]: TimeWindow[]
  }
}

interface TimeWindow {
  start: string
  end: string
}

const emptyFormData: FacilityFormData = {
  name: '',
  type: 'Room',
  description: '',
  address: '',
  image_urls: [],
  surface_type: '',
  indoor: true,
  amenities: [],
  hourly_rate_cents: 0,
  min_booking_minutes: 60,
  booking_increment: 30,
  buffer_before_min: 0,
  buffer_after_min: 0,
  open_hours_json: {
    timezone: 'America/New_York',
    weekly: {
      mon: [{ start: '08:00', end: '21:00' }],
      tue: [{ start: '08:00', end: '21:00' }],
      wed: [{ start: '08:00', end: '21:00' }],
      thu: [{ start: '08:00', end: '21:00' }],
      fri: [{ start: '08:00', end: '21:00' }],
      sat: [{ start: '09:00', end: '19:00' }],
      sun: [],
    },
  },
  max_advance_days: 120,
  cancellation_policy: '',
  active: true,
}

export function FacilityEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('details')
  const [formData, setFormData] = useState<FacilityFormData>(emptyFormData)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [newAmenity, setNewAmenity] = useState('')

  useEffect(() => {
    if (id) {
      fetchFacility(id)
    }
  }, [id])

  const fetchFacility = async (facilityId: string) => {
    try {
      setLoading(true)
      const response = await api.get(`/admin/facilities/${facilityId}`)
      setFormData(response.data)
    } catch (error) {
      console.error('Failed to fetch facility:', error)
      alert('Failed to load facility')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!formData.name || formData.name.length < 1 || formData.name.length > 120) {
      alert('Name must be between 1 and 120 characters')
      return
    }

    if (formData.min_booking_minutes % formData.booking_increment !== 0) {
      alert('Minimum booking minutes must be a multiple of booking increment')
      return
    }

    try {
      setSaving(true)
      if (id) {
        await api.patch(`/admin/facilities/${id}`, formData)
        alert('Facility updated successfully')
      } else {
        const response = await api.post('/admin/facilities', formData)
        navigate(`/admin/facilities/${response.data.id}`)
        alert('Facility created successfully')
      }
    } catch (error: any) {
      console.error('Failed to save facility:', error)
      alert(error.response?.data?.error || 'Failed to save facility')
    } finally {
      setSaving(false)
    }
  }

  const addAmenity = () => {
    if (newAmenity && !formData.amenities.includes(newAmenity)) {
      setFormData({
        ...formData,
        amenities: [...formData.amenities, newAmenity],
      })
      setNewAmenity('')
    }
  }

  const removeAmenity = (amenity: string) => {
    setFormData({
      ...formData,
      amenities: formData.amenities.filter((a) => a !== amenity),
    })
  }

  const updateHours = (day: string, windows: TimeWindow[]) => {
    setFormData({
      ...formData,
      open_hours_json: {
        ...formData.open_hours_json,
        weekly: {
          ...formData.open_hours_json.weekly,
          [day]: windows,
        },
      },
    })
  }

  const addTimeWindow = (day: string) => {
    const windows = formData.open_hours_json.weekly[day] || []
    updateHours(day, [...windows, { start: '09:00', end: '17:00' }])
  }

  const removeTimeWindow = (day: string, index: number) => {
    const windows = formData.open_hours_json.weekly[day] || []
    updateHours(day, windows.filter((_, i) => i !== index))
  }

  const copyMondayToWeekdays = () => {
    const monWindows = formData.open_hours_json.weekly.mon || []
    setFormData({
      ...formData,
      open_hours_json: {
        ...formData.open_hours_json,
        weekly: {
          ...formData.open_hours_json.weekly,
          tue: [...monWindows],
          wed: [...monWindows],
          thu: [...monWindows],
          fri: [...monWindows],
        },
      },
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900 flex items-center justify-center">
        <div className="text-neutral-600 dark:text-neutral-400">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Building2 className="h-8 w-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">
                {id ? 'Edit Facility' : 'New Facility'}
              </h1>
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                Configure reservable space details and availability
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/admin/facilities')}
              className="px-4 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
            >
              <X className="h-4 w-4 inline mr-2" />
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="h-4 w-4 inline mr-2" />
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-neutral-200 dark:border-neutral-700 mb-6">
          <nav className="flex gap-6">
            {['details', 'hours', 'pricing', 'gallery'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-sm p-6">
          <form onSubmit={handleSubmit}>
            {activeTab === 'details' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                      Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                      required
                      maxLength={120}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                      Type *
                    </label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                      required
                    >
                      <option value="Room">Room</option>
                      <option value="Gym">Gym</option>
                      <option value="Field">Field</option>
                      <option value="Court">Court</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Address
                  </label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={4}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                      Surface Type
                    </label>
                    <input
                      type="text"
                      value={formData.surface_type}
                      onChange={(e) => setFormData({ ...formData, surface_type: e.target.value })}
                      placeholder="e.g., Hardwood, Turf, Concrete"
                      className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                    />
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="indoor"
                        checked={formData.indoor}
                        onChange={(e) => setFormData({ ...formData, indoor: e.target.checked })}
                        className="h-4 w-4 text-blue-600 rounded"
                      />
                      <label htmlFor="indoor" className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                        Indoor
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="active"
                        checked={formData.active}
                        onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                        className="h-4 w-4 text-blue-600 rounded"
                      />
                      <label htmlFor="active" className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                        Active
                      </label>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Amenities
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newAmenity}
                      onChange={(e) => setNewAmenity(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addAmenity())}
                      placeholder="Add amenity (e.g., WiFi, Parking)"
                      className="flex-1 px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                      maxLength={40}
                    />
                    <button
                      type="button"
                      onClick={addAmenity}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {formData.amenities.map((amenity) => (
                      <span
                        key={amenity}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-400 rounded-full text-sm"
                      >
                        {amenity}
                        <button
                          type="button"
                          onClick={() => removeAmenity(amenity)}
                          className="hover:text-blue-900 dark:hover:text-blue-300"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'hours' && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Timezone
                  </label>
                  <select
                    value={formData.open_hours_json.timezone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        open_hours_json: { ...formData.open_hours_json, timezone: e.target.value },
                      })
                    }
                    className="w-full md:w-1/2 px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                  >
                    <option value="America/New_York">Eastern Time</option>
                    <option value="America/Chicago">Central Time</option>
                    <option value="America/Denver">Mountain Time</option>
                    <option value="America/Los_Angeles">Pacific Time</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={copyMondayToWeekdays}
                  className="px-4 py-2 bg-neutral-100 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-600"
                >
                  Copy Monday to Tue-Fri
                </button>

                {['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((day) => (
                  <div key={day} className="border-t border-neutral-200 dark:border-neutral-700 pt-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium text-neutral-900 dark:text-white capitalize">{day}day</h4>
                      <button
                        type="button"
                        onClick={() => addTimeWindow(day)}
                        className="text-sm text-blue-600 hover:text-blue-700"
                      >
                        + Add Window
                      </button>
                    </div>
                    <div className="space-y-2">
                      {(formData.open_hours_json.weekly[day] || []).map((window, index) => (
                        <div key={index} className="flex items-center gap-3">
                          <input
                            type="time"
                            value={window.start}
                            onChange={(e) => {
                              const windows = [...formData.open_hours_json.weekly[day]]
                              windows[index] = { ...windows[index], start: e.target.value }
                              updateHours(day, windows)
                            }}
                            className="px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                          />
                          <span className="text-neutral-600 dark:text-neutral-400">to</span>
                          <input
                            type="time"
                            value={window.end}
                            onChange={(e) => {
                              const windows = [...formData.open_hours_json.weekly[day]]
                              windows[index] = { ...windows[index], end: e.target.value }
                              updateHours(day, windows)
                            }}
                            className="px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => removeTimeWindow(day, index)}
                            className="text-red-600 hover:text-red-700"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                      {(formData.open_hours_json.weekly[day] || []).length === 0 && (
                        <div className="text-sm text-neutral-500 dark:text-neutral-400">Closed</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'pricing' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                      Hourly Rate (USD) *
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-500">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={(formData.hourly_rate_cents / 100).toFixed(2)}
                        onChange={(e) =>
                          setFormData({ ...formData, hourly_rate_cents: Math.round(parseFloat(e.target.value) * 100) })
                        }
                        className="w-full pl-8 pr-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                      Min Booking (minutes) *
                    </label>
                    <input
                      type="number"
                      min="30"
                      step="15"
                      value={formData.min_booking_minutes}
                      onChange={(e) => setFormData({ ...formData, min_booking_minutes: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                      Booking Increment (minutes) *
                    </label>
                    <select
                      value={formData.booking_increment}
                      onChange={(e) => setFormData({ ...formData, booking_increment: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                      required
                    >
                      <option value="15">15 minutes</option>
                      <option value="30">30 minutes</option>
                      <option value="60">60 minutes</option>
                    </select>
                    <p className="mt-1 text-xs text-neutral-500">Users can book in these time steps</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                      Max Advance Days *
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.max_advance_days}
                      onChange={(e) => setFormData({ ...formData, max_advance_days: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                      Buffer Before (minutes)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.buffer_before_min}
                      onChange={(e) => setFormData({ ...formData, buffer_before_min: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                    />
                    <p className="mt-1 text-xs text-neutral-500">Setup time before reservations</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                      Buffer After (minutes)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.buffer_after_min}
                      onChange={(e) => setFormData({ ...formData, buffer_after_min: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                    />
                    <p className="mt-1 text-xs text-neutral-500">Cleanup time after reservations</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Cancellation Policy
                  </label>
                  <textarea
                    value={formData.cancellation_policy}
                    onChange={(e) => setFormData({ ...formData, cancellation_policy: e.target.value })}
                    rows={3}
                    placeholder="e.g., 24-hour notice required for full refund"
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                  />
                </div>
              </div>
            )}

            {activeTab === 'gallery' && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Image URLs
                  </label>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-3">
                    Add HTTPS image URLs (max 12). Image upload feature coming soon.
                  </p>
                  {formData.image_urls.map((url, index) => (
                    <div key={index} className="flex gap-2 mb-2">
                      <input
                        type="url"
                        value={url}
                        onChange={(e) => {
                          const urls = [...formData.image_urls]
                          urls[index] = e.target.value
                          setFormData({ ...formData, image_urls: urls })
                        }}
                        className="flex-1 px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white"
                        placeholder="https://..."
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const urls = formData.image_urls.filter((_, i) => i !== index)
                          setFormData({ ...formData, image_urls: urls })
                        }}
                        className="px-3 py-2 text-red-600 hover:text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  {formData.image_urls.length < 12 && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, image_urls: [...formData.image_urls, ''] })}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      + Add Image URL
                    </button>
                  )}
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}
