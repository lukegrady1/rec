import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ParticipantSelector } from './ParticipantSelector'
import { RegistrationReview } from './RegistrationReview'
import { useProgram } from '@/features/programs/api'
import { useParticipants } from '@/features/participants/api'
import { useCreateRegistration } from './api'

const STEPS = [
  { id: 1, name: 'Select Participant', description: 'Who are you registering?' },
  { id: 2, name: 'Review & Confirm', description: 'Review your registration' },
  { id: 3, name: 'Payment', description: 'Complete payment' },
]

export function RegistrationFlowPage() {
  const { orgSlug, programId } = useParams<{ orgSlug: string; programId: string }>()
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState(1)
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null)

  const { data: programData, isLoading: isProgramLoading } = useProgram(orgSlug!, programId!)
  const { data: participantsData } = useParticipants(orgSlug!)
  const { mutate: createRegistration, isPending: isRegistering } = useCreateRegistration(orgSlug!)

  const program = programData?.data
  const programMeta = programData?.meta
  const participant = participantsData?.data.find((p) => p.id === selectedParticipantId)

  const isFull = program?.capacity && programMeta && programMeta.total_active >= program.capacity
  const willBeWaitlisted = isFull && program?.waitlist_enabled

  const canProceedToReview = selectedParticipantId && participant
  const canSubmit = canProceedToReview && currentStep === 2

  const handleNext = () => {
    if (currentStep === 1 && canProceedToReview) {
      setCurrentStep(2)
    } else if (currentStep === 2 && canSubmit) {
      handleSubmitRegistration()
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    } else {
      navigate(`/${orgSlug}/programs/${programId}`)
    }
  }

  const handleSubmitRegistration = () => {
    if (!selectedParticipantId || !program) return

    createRegistration(
      {
        program_id: program.id,
        participant_id: selectedParticipantId,
      },
      {
        onSuccess: (response) => {
          // If payment is required and not waitlisted, go to payment
          if (program.price_cents > 0 && !willBeWaitlisted) {
            setCurrentStep(3)
            // TODO: Integrate Stripe payment
            // For now, just show success after a delay
            setTimeout(() => {
              navigate(`/${orgSlug}/registrations?success=true`)
            }, 2000)
          } else {
            // Free program or waitlisted - go straight to success
            navigate(`/${orgSlug}/registrations?success=true&waitlist=${willBeWaitlisted}`)
          }
        },
        onError: (error: any) => {
          const errorMessage = error?.response?.data?.message || 'Failed to create registration'
          alert(errorMessage)
        },
      }
    )
  }

  if (isProgramLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!program) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="p-6">
          <h2 className="text-xl font-bold text-red-600 mb-2">Program Not Found</h2>
          <p className="text-gray-600 mb-4">The program you're trying to register for doesn't exist.</p>
          <Button onClick={() => navigate(`/${orgSlug}/programs`)}>
            Back to Programs
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Button
            variant="ghost"
            onClick={handleBack}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-2xl font-bold text-gray-900">
            Register for {program.title}
          </h1>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <nav aria-label="Progress">
            <ol className="flex items-center justify-between">
              {STEPS.map((step, stepIdx) => (
                <li
                  key={step.id}
                  className={`relative ${
                    stepIdx !== STEPS.length - 1 ? 'flex-1' : ''
                  }`}
                >
                  <div className="flex items-center">
                    <div className="relative flex items-center justify-center">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                          currentStep > step.id
                            ? 'bg-blue-600 border-blue-600'
                            : currentStep === step.id
                            ? 'border-blue-600 bg-white'
                            : 'border-gray-300 bg-white'
                        }`}
                      >
                        {currentStep > step.id ? (
                          <Check className="h-5 w-5 text-white" />
                        ) : (
                          <span
                            className={`text-sm font-semibold ${
                              currentStep === step.id
                                ? 'text-blue-600'
                                : 'text-gray-500'
                            }`}
                          >
                            {step.id}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="ml-4 min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium ${
                          currentStep >= step.id ? 'text-gray-900' : 'text-gray-500'
                        }`}
                      >
                        {step.name}
                      </p>
                      <p className="text-xs text-gray-500 hidden sm:block">
                        {step.description}
                      </p>
                    </div>
                  </div>
                  {stepIdx !== STEPS.length - 1 && (
                    <div
                      className="absolute top-5 left-[calc(50%+2.5rem)] w-[calc(100%-5rem)] h-0.5 bg-gray-300"
                      aria-hidden="true"
                    />
                  )}
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentStep === 1 && (
          <ParticipantSelector
            orgSlug={orgSlug!}
            selectedParticipantId={selectedParticipantId}
            onSelectParticipant={setSelectedParticipantId}
            programMinAge={program.min_age}
            programMaxAge={program.max_age}
          />
        )}

        {currentStep === 2 && participant && (
          <RegistrationReview
            program={program}
            participant={participant}
            programMeta={programMeta}
          />
        )}

        {currentStep === 3 && (
          <Card className="p-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 mb-4">
              <Check className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              Processing Registration...
            </h3>
            <p className="text-gray-600 mb-4">
              Please wait while we complete your registration.
            </p>
            <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          </Card>
        )}

        {/* Navigation Buttons */}
        {currentStep < 3 && (
          <div className="mt-8 flex items-center justify-between">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={isRegistering}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              {currentStep === 1 ? 'Cancel' : 'Back'}
            </Button>

            <Button
              onClick={handleNext}
              disabled={
                (currentStep === 1 && !canProceedToReview) ||
                (currentStep === 2 && !canSubmit) ||
                isRegistering
              }
              size="lg"
            >
              {isRegistering ? (
                <>
                  <div className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-solid border-white border-r-transparent mr-2"></div>
                  Processing...
                </>
              ) : currentStep === 2 ? (
                willBeWaitlisted ? (
                  'Join Waitlist'
                ) : program.price_cents > 0 ? (
                  'Proceed to Payment'
                ) : (
                  'Complete Registration'
                )
              ) : (
                <>
                  Continue
                  <ArrowRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
