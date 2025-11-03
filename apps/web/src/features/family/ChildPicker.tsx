import { useEffect, useState } from 'react'
import { Check, AlertCircle, User, Plus } from 'lucide-react'

interface ChildProfile {
  id: string
  first_name: string
  last_name: string
  dob: string
  gender?: string
  grade?: string
  avatar_url?: string
  medical_notes?: string
  allergies?: string
}

interface Program {
  id: string
  title: string
  min_age?: number
  max_age?: number
  start_date?: string
}

interface ChildPickerProps {
  program?: Program
  selectedChildId?: string
  onSelect: (childId: string) => void
  onAddChild?: () => void
}

export function ChildPicker({ program, selectedChildId, onSelect, onAddChild }: ChildPickerProps) {
  const [children, setChildren] = useState<ChildProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchChildren()
  }, [])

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
      } else {
        setError('Failed to load children')
      }
    } catch (err) {
      setError('Failed to load children')
    } finally {
      setLoading(false)
    }
  }

  const calculateAge = (dob: string, referenceDate?: string) => {
    const birthDate = new Date(dob)
    const reference = referenceDate ? new Date(referenceDate) : new Date()
    let age = reference.getFullYear() - birthDate.getFullYear()
    const monthDiff = reference.getMonth() - birthDate.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && reference.getDate() < birthDate.getDate())) {
      age--
    }
    return age
  }

  const checkEligibility = (child: ChildProfile) => {
    if (!program) return { eligible: true, reason: null }

    const age = calculateAge(child.dob, program.start_date)

    if (program.min_age !== undefined && age < program.min_age) {
      return {
        eligible: false,
        reason: `Too young. Minimum age is ${program.min_age}`,
      }
    }

    if (program.max_age !== undefined && age > program.max_age) {
      return {
        eligible: false,
        reason: `Too old. Maximum age is ${program.max_age}`,
      }
    }

    return { eligible: true, reason: null }
  }

  if (loading) {
    return (
      <div className="flex h-32 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 p-4 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-200">
        {error}
      </div>
    )
  }

  if (children.length === 0) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-8 text-center dark:bg-neutral-900 dark:border-neutral-800">
        <User className="mx-auto mb-3 h-12 w-12 text-neutral-300 dark:text-neutral-700" />
        <h3 className="mb-2 font-semibold">No children found</h3>
        <p className="mb-4 text-sm text-neutral-500 dark:text-neutral-400">
          You need to add a child before registering for programs.
        </p>
        {onAddChild && (
          <button
            onClick={onAddChild}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Child
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium">
        Select Child <span className="text-red-500">*</span>
      </label>
      <div className="grid gap-3">
        {children.map((child) => {
          const eligibility = checkEligibility(child)
          const isSelected = selectedChildId === child.id
          const age = calculateAge(child.dob, program?.start_date)

          return (
            <button
              key={child.id}
              type="button"
              onClick={() => eligibility.eligible && onSelect(child.id)}
              disabled={!eligibility.eligible}
              className={`group relative rounded-xl border-2 p-4 text-left transition-all ${
                isSelected
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/20'
                  : eligibility.eligible
                  ? 'border-neutral-200 bg-white hover:border-blue-300 hover:bg-blue-50/50 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:bg-neutral-800'
                  : 'border-neutral-200 bg-neutral-50 opacity-60 dark:border-neutral-800 dark:bg-neutral-900/50'
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Avatar */}
                <div
                  className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                    isSelected
                      ? 'bg-blue-600 text-white'
                      : eligibility.eligible
                      ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white'
                      : 'bg-neutral-300 text-neutral-600 dark:bg-neutral-700 dark:text-neutral-400'
                  }`}
                >
                  {child.first_name[0]}
                  {child.last_name[0]}
                </div>

                {/* Child Info */}
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold">
                        {child.first_name} {child.last_name}
                      </h3>
                      <p className="text-sm text-neutral-500 dark:text-neutral-400">
                        Age {age}
                        {child.grade && ` • ${child.grade}`}
                      </p>
                    </div>
                    {isSelected && (
                      <div className="rounded-full bg-blue-600 p-1">
                        <Check className="h-4 w-4 text-white" />
                      </div>
                    )}
                  </div>

                  {/* Eligibility Warning */}
                  {!eligibility.eligible && eligibility.reason && (
                    <div className="mt-2 flex items-start gap-2 rounded-lg bg-amber-50 p-2 dark:bg-amber-900/20">
                      <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600 dark:text-amber-400" />
                      <p className="text-xs text-amber-800 dark:text-amber-200">{eligibility.reason}</p>
                    </div>
                  )}

                  {/* Medical Alert */}
                  {eligibility.eligible && (child.medical_notes || child.allergies) && (
                    <div className="mt-2 rounded-lg bg-amber-50 p-2 dark:bg-amber-900/20">
                      <p className="text-xs font-medium text-amber-900 dark:text-amber-200">
                        Medical Information on File
                      </p>
                      {child.allergies && (
                        <p className="text-xs text-amber-800 dark:text-amber-300">
                          Allergies: {child.allergies}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Add Another Child */}
      {onAddChild && (
        <button
          type="button"
          onClick={onAddChild}
          className="w-full rounded-xl border-2 border-dashed border-neutral-300 p-4 text-sm font-medium text-neutral-600 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600 dark:border-neutral-700 dark:text-neutral-400 dark:hover:bg-blue-900/20 dark:hover:text-blue-400"
        >
          <Plus className="mx-auto mb-1 h-5 w-5" />
          Add Another Child
        </button>
      )}
    </div>
  )
}
