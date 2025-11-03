import { useState } from 'react'
import { X, ChevronRight, User, Heart, Phone, FileText } from 'lucide-react'

interface AddChildModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

interface ChildFormData {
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
}

type FormStep = 'basic' | 'medical' | 'emergency' | 'review'

export function AddChildModal({ isOpen, onClose, onSuccess }: AddChildModalProps) {
  const [step, setStep] = useState<FormStep>('basic')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState<ChildFormData>({
    first_name: '',
    last_name: '',
    dob: '',
    gender: '',
    grade: '',
    school: '',
    jersey_size: '',
    medical_notes: '',
    allergies: '',
    medications: '',
    special_needs: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relationship: '',
    doctor_name: '',
    doctor_phone: '',
    insurance_provider: '',
    insurance_policy_number: '',
  })

  if (!isOpen) return null

  const updateField = (field: keyof ChildFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setError(null)
  }

  const validateBasicInfo = () => {
    if (!formData.first_name.trim()) {
      setError('First name is required')
      return false
    }
    if (!formData.last_name.trim()) {
      setError('Last name is required')
      return false
    }
    if (!formData.dob) {
      setError('Date of birth is required')
      return false
    }
    return true
  }

  const handleNext = () => {
    if (step === 'basic') {
      if (!validateBasicInfo()) return
      setStep('medical')
    } else if (step === 'medical') {
      setStep('emergency')
    } else if (step === 'emergency') {
      setStep('review')
    }
  }

  const handleBack = () => {
    if (step === 'medical') setStep('basic')
    else if (step === 'emergency') setStep('medical')
    else if (step === 'review') setStep('emergency')
  }

  const handleSubmit = async () => {
    if (!validateBasicInfo()) return

    setLoading(true)
    setError(null)

    try {
      const token = localStorage.getItem('access_token')

      // Create payload with only non-empty fields
      const payload: any = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        dob: formData.dob,
      }

      // Add optional fields only if they have values
      Object.keys(formData).forEach((key) => {
        const value = formData[key as keyof ChildFormData]
        if (value && key !== 'first_name' && key !== 'last_name' && key !== 'dob') {
          payload[key] = value
        }
      })

      const response = await fetch('http://localhost:8080/api/v1/orgs/demo-org/family/children', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Failed to add child')
      }

      onSuccess()
      onClose()

      // Reset form
      setFormData({
        first_name: '',
        last_name: '',
        dob: '',
        gender: '',
        grade: '',
        school: '',
        jersey_size: '',
        medical_notes: '',
        allergies: '',
        medications: '',
        special_needs: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
        emergency_contact_relationship: '',
        doctor_name: '',
        doctor_phone: '',
        insurance_provider: '',
        insurance_policy_number: '',
      })
      setStep('basic')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add child')
    } finally {
      setLoading(false)
    }
  }

  const calculateAge = (dob: string) => {
    if (!dob) return null
    const birthDate = new Date(dob)
    const today = new Date()
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    return age
  }

  const steps = [
    { id: 'basic', label: 'Basic Info', icon: User },
    { id: 'medical', label: 'Medical', icon: Heart },
    { id: 'emergency', label: 'Emergency', icon: Phone },
    { id: 'review', label: 'Review', icon: FileText },
  ]

  const currentStepIndex = steps.findIndex((s) => s.id === step)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl dark:bg-neutral-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 p-6 dark:border-neutral-800">
          <div>
            <h2 className="text-xl font-bold">Add Child</h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Step {currentStepIndex + 1} of {steps.length}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Progress Steps */}
        <div className="flex border-b border-neutral-200 p-6 dark:border-neutral-800">
          {steps.map((s, index) => {
            const Icon = s.icon
            const isActive = s.id === step
            const isCompleted = index < currentStepIndex

            return (
              <div key={s.id} className="flex flex-1 items-center">
                <div className="flex items-center gap-2">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : isCompleted
                        ? 'bg-green-500 text-white'
                        : 'bg-neutral-200 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span
                    className={`hidden text-sm font-medium sm:block ${
                      isActive
                        ? 'text-blue-600 dark:text-blue-400'
                        : isCompleted
                        ? 'text-green-600 dark:text-green-400'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <ChevronRight className="mx-2 h-4 w-4 text-neutral-300 dark:text-neutral-700" />
                )}
              </div>
            )
          })}
        </div>

        {/* Form Content */}
        <div className="max-h-[60vh] overflow-y-auto p-6">
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-200">
              {error}
            </div>
          )}

          {/* Basic Info Step */}
          {step === 'basic' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.first_name}
                    onChange={(e) => updateField('first_name', e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                    placeholder="John"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Last Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.last_name}
                    onChange={(e) => updateField('last_name', e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                    placeholder="Doe"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Date of Birth <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.dob}
                    onChange={(e) => updateField('dob', e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                  />
                  {formData.dob && (
                    <p className="mt-1 text-xs text-neutral-500">Age: {calculateAge(formData.dob)}</p>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Gender</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => updateField('gender', e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                  >
                    <option value="">Select gender</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                    <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">Grade</label>
                  <input
                    type="text"
                    value={formData.grade}
                    onChange={(e) => updateField('grade', e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                    placeholder="5th Grade"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Jersey Size</label>
                  <select
                    value={formData.jersey_size}
                    onChange={(e) => updateField('jersey_size', e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                  >
                    <option value="">Select size</option>
                    <option value="YXS">Youth XS</option>
                    <option value="YS">Youth S</option>
                    <option value="YM">Youth M</option>
                    <option value="YL">Youth L</option>
                    <option value="YXL">Youth XL</option>
                    <option value="AS">Adult S</option>
                    <option value="AM">Adult M</option>
                    <option value="AL">Adult L</option>
                    <option value="AXL">Adult XL</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">School</label>
                <input
                  type="text"
                  value={formData.school}
                  onChange={(e) => updateField('school', e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                  placeholder="Lincoln Elementary"
                />
              </div>
            </div>
          )}

          {/* Medical Step */}
          {step === 'medical' && (
            <div className="space-y-4">
              <div className="rounded-lg bg-blue-50 p-3 dark:bg-blue-900/20">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  Medical information helps coaches and staff provide the best care for your child.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">Allergies</label>
                <textarea
                  value={formData.allergies}
                  onChange={(e) => updateField('allergies', e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                  placeholder="Peanuts, pollen, etc."
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">Medications</label>
                <textarea
                  value={formData.medications}
                  onChange={(e) => updateField('medications', e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                  placeholder="List any regular medications"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">Special Needs</label>
                <textarea
                  value={formData.special_needs}
                  onChange={(e) => updateField('special_needs', e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                  placeholder="Any special accommodations or needs"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">Additional Medical Notes</label>
                <textarea
                  value={formData.medical_notes}
                  onChange={(e) => updateField('medical_notes', e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                  placeholder="Any other medical information coaches should know"
                />
              </div>
            </div>
          )}

          {/* Emergency Step */}
          {step === 'emergency' && (
            <div className="space-y-4">
              <div className="rounded-lg bg-amber-50 p-3 dark:bg-amber-900/20">
                <p className="text-sm text-amber-800 dark:text-amber-200">
                  This information is used in case of emergencies during programs.
                </p>
              </div>

              <h3 className="font-semibold">Emergency Contact</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">Contact Name</label>
                  <input
                    type="text"
                    value={formData.emergency_contact_name}
                    onChange={(e) => updateField('emergency_contact_name', e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                    placeholder="Jane Doe"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Phone Number</label>
                  <input
                    type="tel"
                    value={formData.emergency_contact_phone}
                    onChange={(e) => updateField('emergency_contact_phone', e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                    placeholder="(555) 123-4567"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Relationship</label>
                <input
                  type="text"
                  value={formData.emergency_contact_relationship}
                  onChange={(e) => updateField('emergency_contact_relationship', e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                  placeholder="Mother, Father, Grandparent, etc."
                />
              </div>

              <h3 className="mt-6 font-semibold">Doctor Information</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">Doctor Name</label>
                  <input
                    type="text"
                    value={formData.doctor_name}
                    onChange={(e) => updateField('doctor_name', e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                    placeholder="Dr. Smith"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Doctor Phone</label>
                  <input
                    type="tel"
                    value={formData.doctor_phone}
                    onChange={(e) => updateField('doctor_phone', e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                    placeholder="(555) 987-6543"
                  />
                </div>
              </div>

              <h3 className="mt-6 font-semibold">Insurance</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">Insurance Provider</label>
                  <input
                    type="text"
                    value={formData.insurance_provider}
                    onChange={(e) => updateField('insurance_provider', e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                    placeholder="Blue Cross"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Policy Number</label>
                  <input
                    type="text"
                    value={formData.insurance_policy_number}
                    onChange={(e) => updateField('insurance_policy_number', e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 focus:border-blue-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800"
                    placeholder="ABC123456789"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Review Step */}
          {step === 'review' && (
            <div className="space-y-6">
              <div className="rounded-lg bg-green-50 p-3 dark:bg-green-900/20">
                <p className="text-sm text-green-800 dark:text-green-200">
                  Please review the information below before adding this child.
                </p>
              </div>

              <div>
                <h3 className="mb-3 font-semibold">Basic Information</h3>
                <dl className="grid gap-2 text-sm">
                  <div className="flex">
                    <dt className="w-32 text-neutral-500">Name:</dt>
                    <dd className="font-medium">{formData.first_name} {formData.last_name}</dd>
                  </div>
                  <div className="flex">
                    <dt className="w-32 text-neutral-500">Date of Birth:</dt>
                    <dd className="font-medium">{formData.dob} (Age {calculateAge(formData.dob)})</dd>
                  </div>
                  {formData.gender && (
                    <div className="flex">
                      <dt className="w-32 text-neutral-500">Gender:</dt>
                      <dd className="font-medium">{formData.gender}</dd>
                    </div>
                  )}
                  {formData.grade && (
                    <div className="flex">
                      <dt className="w-32 text-neutral-500">Grade:</dt>
                      <dd className="font-medium">{formData.grade}</dd>
                    </div>
                  )}
                  {formData.school && (
                    <div className="flex">
                      <dt className="w-32 text-neutral-500">School:</dt>
                      <dd className="font-medium">{formData.school}</dd>
                    </div>
                  )}
                  {formData.jersey_size && (
                    <div className="flex">
                      <dt className="w-32 text-neutral-500">Jersey Size:</dt>
                      <dd className="font-medium">{formData.jersey_size}</dd>
                    </div>
                  )}
                </dl>
              </div>

              {(formData.allergies || formData.medications || formData.medical_notes) && (
                <div>
                  <h3 className="mb-3 font-semibold">Medical Information</h3>
                  <dl className="grid gap-2 text-sm">
                    {formData.allergies && (
                      <div className="flex">
                        <dt className="w-32 text-neutral-500">Allergies:</dt>
                        <dd className="font-medium">{formData.allergies}</dd>
                      </div>
                    )}
                    {formData.medications && (
                      <div className="flex">
                        <dt className="w-32 text-neutral-500">Medications:</dt>
                        <dd className="font-medium">{formData.medications}</dd>
                      </div>
                    )}
                    {formData.medical_notes && (
                      <div className="flex">
                        <dt className="w-32 text-neutral-500">Notes:</dt>
                        <dd className="font-medium">{formData.medical_notes}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              )}

              {(formData.emergency_contact_name || formData.doctor_name) && (
                <div>
                  <h3 className="mb-3 font-semibold">Emergency & Doctor Info</h3>
                  <dl className="grid gap-2 text-sm">
                    {formData.emergency_contact_name && (
                      <div className="flex">
                        <dt className="w-32 text-neutral-500">Emergency:</dt>
                        <dd className="font-medium">
                          {formData.emergency_contact_name} - {formData.emergency_contact_phone}
                        </dd>
                      </div>
                    )}
                    {formData.doctor_name && (
                      <div className="flex">
                        <dt className="w-32 text-neutral-500">Doctor:</dt>
                        <dd className="font-medium">
                          {formData.doctor_name} - {formData.doctor_phone}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-neutral-200 p-6 dark:border-neutral-800">
          <button
            onClick={step === 'basic' ? onClose : handleBack}
            className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            {step === 'basic' ? 'Cancel' : 'Back'}
          </button>
          <button
            onClick={step === 'review' ? handleSubmit : handleNext}
            disabled={loading}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Adding...' : step === 'review' ? 'Add Child' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  )
}
