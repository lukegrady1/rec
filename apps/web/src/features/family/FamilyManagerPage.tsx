import { useEffect, useState } from 'react'
import { Users, Plus, Calendar, Edit, Trash2, User } from 'lucide-react'
import { AppLayout } from '@/components/AppLayout'
import { AddChildModal } from './AddChildModal'

interface ChildProfile {
  id: string
  first_name: string
  last_name: string
  dob: string
  gender?: string
  grade?: string
  school?: string
  jersey_size?: string
  medical_notes?: string
  allergies?: string
  medications?: string
  special_needs?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  emergency_contact_relationship?: string
  doctor_name?: string
  doctor_phone?: string
  insurance_provider?: string
  insurance_policy_number?: string
  avatar_url?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

interface Household {
  id: string
  name: string
  address_line1?: string
  address_line2?: string
  city?: string
  state?: string
  zip?: string
}

export function FamilyManagerPage() {
  const [children, setChildren] = useState<ChildProfile[]>([])
  const [household, setHousehold] = useState<Household | null>(null)
  const [loading, setLoading] = useState(true)
  const [showAddChildModal, setShowAddChildModal] = useState(false)

  useEffect(() => {
    fetchHousehold()
    fetchChildren()
  }, [])

  const fetchHousehold = async () => {
    const token = localStorage.getItem('access_token')
    try {
      const response = await fetch('http://localhost:8080/api/v1/orgs/demo-org/family/household', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setHousehold(data.data)
      } else if (response.status === 404) {
        // No household yet, will need to create one
        setHousehold(null)
      }
    } catch (error) {
      console.error('Failed to fetch household:', error)
    }
  }

  const fetchChildren = async () => {
    const token = localStorage.getItem('access_token')
    try {
      const response = await fetch('http://localhost:8080/api/v1/orgs/demo-org/family/children', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setChildren(data.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch children:', error)
    } finally {
      setLoading(false)
    }
  }

  const calculateAge = (dob: string) => {
    const birthDate = new Date(dob)
    const today = new Date()
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    return age
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="flex h-full items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
            <p className="mt-4 text-neutral-600 dark:text-neutral-400">Loading family information...</p>
          </div>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="p-8">
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Family Manager</h1>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Manage your family members and their information
            </p>
          </div>
          <button
            onClick={() => setShowAddChildModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Child
          </button>
        </div>

        {/* Household Info */}
        {household && (
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:bg-neutral-900 dark:border-neutral-800">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <Users className="h-5 w-5 text-blue-600" />
              Household Information
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">Household Name</p>
                <p className="font-medium">{household.name}</p>
              </div>
              {household.address_line1 && (
                <div>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">Address</p>
                  <p className="font-medium">
                    {household.address_line1}
                    {household.address_line2 && `, ${household.address_line2}`}
                    <br />
                    {household.city && household.state && household.zip &&
                      `${household.city}, ${household.state} ${household.zip}`
                    }
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Children Grid */}
        <div>
          <h2 className="mb-4 text-lg font-semibold">Children ({children.length})</h2>
          {children.length === 0 ? (
            <div className="rounded-2xl border border-neutral-200 bg-white p-12 text-center shadow-sm dark:bg-neutral-900 dark:border-neutral-800">
              <User className="mx-auto mb-4 h-12 w-12 text-neutral-300 dark:text-neutral-700" />
              <h3 className="mb-2 text-lg font-semibold">No children added yet</h3>
              <p className="mb-4 text-sm text-neutral-500 dark:text-neutral-400">
                Add your first child to get started with program registrations
              </p>
              <button
                onClick={() => setShowAddChildModal(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add Your First Child
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {children.map((child) => (
                <div
                  key={child.id}
                  className="group rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:bg-neutral-900 dark:border-neutral-800"
                >
                  <div className="mb-4 flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-semibold">
                        {child.first_name[0]}{child.last_name[0]}
                      </div>
                      <div>
                        <h3 className="font-semibold">
                          {child.first_name} {child.last_name}
                        </h3>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">
                          Age {calculateAge(child.dob)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-neutral-600 dark:text-neutral-400">
                      <Calendar className="h-4 w-4" />
                      <span>Born {formatDate(child.dob)}</span>
                    </div>
                    {child.grade && (
                      <div className="flex items-center gap-2 text-neutral-600 dark:text-neutral-400">
                        <span>Grade: {child.grade}</span>
                      </div>
                    )}
                    {child.school && (
                      <div className="flex items-center gap-2 text-neutral-600 dark:text-neutral-400">
                        <span>{child.school}</span>
                      </div>
                    )}
                  </div>

                  {(child.medical_notes || child.allergies) && (
                    <div className="mt-4 rounded-lg bg-amber-50 p-3 dark:bg-amber-900/20">
                      <p className="text-xs font-medium text-amber-900 dark:text-amber-200">Medical Notes</p>
                      {child.allergies && (
                        <p className="text-xs text-amber-800 dark:text-amber-300">
                          Allergies: {child.allergies}
                        </p>
                      )}
                      {child.medical_notes && (
                        <p className="text-xs text-amber-800 dark:text-amber-300 mt-1">
                          {child.medical_notes}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="mt-4 flex gap-2">
                    <button className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium hover:bg-neutral-50 dark:bg-neutral-800 dark:border-neutral-700 dark:hover:bg-neutral-700 transition-colors">
                      <Edit className="h-4 w-4" />
                      Edit
                    </button>
                    <button className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:bg-neutral-800 dark:border-red-900 dark:hover:bg-red-950 transition-colors">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

          {/* Add Child Modal */}
          <AddChildModal
            isOpen={showAddChildModal}
            onClose={() => setShowAddChildModal(false)}
            onSuccess={() => {
              fetchChildren()
              fetchHousehold()
            }}
          />
        </div>
      </div>
    </AppLayout>
  )
}
