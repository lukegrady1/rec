import { Calendar, User, DollarSign, AlertCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Program, Participant } from '@/lib/types'

interface RegistrationReviewProps {
  program: Program
  participant: Participant
  programMeta?: {
    total_active: number
    total_waitlist: number
    spots_left?: number
  }
}

export function RegistrationReview({
  program,
  participant,
  programMeta,
}: RegistrationReviewProps) {
  const isFull = program.capacity && programMeta && programMeta.total_active >= program.capacity
  const willBeWaitlisted = isFull && program.waitlist_enabled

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

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Review Registration</h3>
        <p className="text-sm text-gray-600">
          Please review the details before completing your registration
        </p>
      </div>

      {/* Program Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Program Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-semibold text-gray-900 mb-2">{program.title}</h4>
            <div className="flex flex-wrap gap-2">
              {program.season && <Badge variant="secondary">{program.season}</Badge>}
              {program.sport_type && <Badge variant="outline">{program.sport_type}</Badge>}
              {willBeWaitlisted && (
                <Badge variant="warning">You'll join the waitlist</Badge>
              )}
            </div>
          </div>

          {program.description && (
            <p className="text-sm text-gray-700">{program.description}</p>
          )}

          <div className="space-y-2 text-sm">
            {(program.start_date || program.end_date) && (
              <div className="flex items-center gap-2 text-gray-600">
                <Calendar className="h-4 w-4" />
                <span>
                  {program.start_date && formatDate(program.start_date)}
                  {program.start_date && program.end_date && ' - '}
                  {program.end_date && formatDate(program.end_date)}
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 text-gray-600">
              <DollarSign className="h-4 w-4" />
              <span className="font-semibold text-gray-900">
                {formatCurrency(program.price_cents)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Participant Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Participant Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
              <User className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">
                {participant.first_name} {participant.last_name}
              </p>
              {participant.dob && (
                <p className="text-sm text-gray-600">
                  {calculateAge(participant.dob)} years old
                </p>
              )}
            </div>
          </div>

          {participant.emergency_contact_name && (
            <div className="text-sm">
              <p className="text-gray-600">Emergency Contact:</p>
              <p className="font-medium">
                {participant.emergency_contact_name}
                {participant.emergency_contact_phone && ` - ${participant.emergency_contact_phone}`}
              </p>
            </div>
          )}

          {participant.medical_notes && (
            <div className="text-sm">
              <p className="text-gray-600">Medical Notes:</p>
              <p className="text-gray-900">{participant.medical_notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Waitlist Notice */}
      {willBeWaitlisted && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="pt-6">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-yellow-900 mb-1">
                  Joining Waitlist
                </h4>
                <p className="text-sm text-yellow-800">
                  This program is currently full. You'll be added to the waitlist and
                  automatically enrolled if a spot becomes available. You won't be charged
                  until you're moved from the waitlist to active status.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Price Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Payment Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Program Fee:</span>
              <span className="font-medium">{formatCurrency(program.price_cents)}</span>
            </div>
            {willBeWaitlisted && (
              <div className="flex justify-between text-sm text-yellow-600">
                <span>Waitlist:</span>
                <span className="font-medium">No charge until enrolled</span>
              </div>
            )}
            <div className="border-t pt-2 mt-2">
              <div className="flex justify-between">
                <span className="font-semibold text-gray-900">
                  {willBeWaitlisted ? 'Future Total:' : 'Total Due Today:'}
                </span>
                <span className="font-bold text-lg text-gray-900">
                  {willBeWaitlisted ? formatCurrency(0) : formatCurrency(program.price_cents)}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Terms Notice */}
      <div className="text-xs text-gray-600 p-4 bg-gray-50 rounded-lg">
        <p>
          By completing this registration, you agree to the program's terms and conditions.
          {!willBeWaitlisted && ' Your payment will be processed immediately.'}
        </p>
      </div>
    </div>
  )
}
