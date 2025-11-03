import { useState } from 'react'
import { Plus, User, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AddParticipantDialog } from './AddParticipantDialog'
import { useParticipants } from '@/features/participants/api'
import type { Participant } from '@/lib/types'

interface ParticipantSelectorProps {
  orgSlug: string
  selectedParticipantId: string | null
  onSelectParticipant: (participantId: string) => void
  programMinAge?: number
  programMaxAge?: number
}

export function ParticipantSelector({
  orgSlug,
  selectedParticipantId,
  onSelectParticipant,
  programMinAge,
  programMaxAge,
}: ParticipantSelectorProps) {
  const [showAddDialog, setShowAddDialog] = useState(false)
  const { data, isLoading } = useParticipants(orgSlug)

  const participants = data?.data || []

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

  const isEligible = (participant: Participant) => {
    if (!participant.dob) return true // Can't determine, assume eligible
    const age = calculateAge(participant.dob)

    if (programMinAge && age < programMinAge) return false
    if (programMaxAge && age > programMaxAge) return false
    return true
  }

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
        <p className="mt-2 text-sm text-gray-600">Loading participants...</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Select Participant</h3>
          <p className="text-sm text-gray-600">
            Choose who you're registering for this program
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowAddDialog(true)}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add New
        </Button>
      </div>

      {participants.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
              <User className="h-8 w-8 text-gray-400" />
            </div>
            <h4 className="font-medium text-gray-900 mb-2">No participants yet</h4>
            <p className="text-sm text-gray-600 mb-4">
              Add a participant to continue with registration
            </p>
            <Button onClick={() => setShowAddDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Participant
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {participants.map((participant) => {
            const eligible = isEligible(participant)
            const age = participant.dob ? calculateAge(participant.dob) : null
            const isSelected = selectedParticipantId === participant.id

            return (
              <Card
                key={participant.id}
                className={`cursor-pointer transition-all ${
                  isSelected
                    ? 'ring-2 ring-blue-600 border-blue-600'
                    : 'hover:shadow-md'
                } ${!eligible ? 'opacity-60' : ''}`}
                onClick={() => eligible && onSelectParticipant(participant.id)}
              >
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                        <User className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">
                          {participant.first_name} {participant.last_name}
                        </h4>
                        {age !== null && (
                          <div className="flex items-center gap-1 text-sm text-gray-600">
                            <Calendar className="h-3 w-3" />
                            <span>{age} years old</span>
                          </div>
                        )}
                      </div>
                    </div>
                    {isSelected && (
                      <Badge variant="default">Selected</Badge>
                    )}
                  </div>

                  {!eligible && (
                    <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
                      Not eligible for this program
                      {programMinAge && programMaxAge && (
                        <span> (Ages {programMinAge}-{programMaxAge})</span>
                      )}
                    </div>
                  )}

                  {participant.medical_notes && (
                    <div className="mt-2 text-xs text-gray-500">
                      Has medical notes
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <AddParticipantDialog
        open={showAddDialog}
        onClose={() => setShowAddDialog(false)}
        orgSlug={orgSlug}
        onSuccess={(participant) => {
          setShowAddDialog(false)
          onSelectParticipant(participant.id)
        }}
      />
    </div>
  )
}
