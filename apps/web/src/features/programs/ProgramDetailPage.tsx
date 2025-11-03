import { useParams, Link, useNavigate } from 'react-router-dom'
import { Calendar, Users, DollarSign, Clock, MapPin, ArrowLeft, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils'
import { useProgram } from './api'
import { PublicLayout } from '@/components/PublicLayout'

export function ProgramDetailPage() {
  const { orgSlug, programId } = useParams<{ orgSlug: string; programId: string }>()
  const navigate = useNavigate()

  const { data, isLoading, error } = useProgram(orgSlug!, programId!)

  if (isLoading) {
    return (
      <PublicLayout orgSlug={orgSlug}>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          <p className="mt-4 text-gray-600">Loading program details...</p>
        </div>
        </div>
      </PublicLayout>
    )
  }

  if (error || !data) {
    return (
      <PublicLayout orgSlug={orgSlug}>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="text-red-600">Program Not Found</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              The program you're looking for doesn't exist or has been removed.
            </p>
            <Button onClick={() => navigate(`/${orgSlug}/programs`)}>
              Back to Programs
            </Button>
          </CardContent>
        </Card>
        </div>
      </PublicLayout>
    )
  }

  const { data: program, meta } = data
  const spotsLeft = meta.spots_left
  const isFull = program.capacity && meta.total_active >= program.capacity

  const isRegistrationOpen = () => {
    const now = new Date()
    if (program.registration_opens && new Date(program.registration_opens) > now) {
      return false
    }
    if (program.registration_closes && new Date(program.registration_closes) < now) {
      return false
    }
    return program.active
  }

  const canRegister = isRegistrationOpen()

  const getRegistrationMessage = () => {
    if (!program.active) return { text: 'This program is no longer active', variant: 'destructive' as const }

    const now = new Date()
    if (program.registration_opens && new Date(program.registration_opens) > now) {
      return {
        text: `Registration opens ${formatDateTime(program.registration_opens)}`,
        variant: 'secondary' as const
      }
    }
    if (program.registration_closes && new Date(program.registration_closes) < now) {
      return { text: 'Registration has closed', variant: 'destructive' as const }
    }
    if (isFull && !program.waitlist_enabled) {
      return { text: 'Program is full', variant: 'destructive' as const }
    }
    if (isFull && program.waitlist_enabled) {
      return { text: 'Join waitlist - program is currently full', variant: 'warning' as const }
    }
    if (spotsLeft !== undefined && spotsLeft <= 5 && spotsLeft > 0) {
      return { text: `Only ${spotsLeft} spots remaining!`, variant: 'warning' as const }
    }
    return null
  }

  const registrationMessage = getRegistrationMessage()

  return (
    <PublicLayout orgSlug={orgSlug}>
      <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Button
            variant="ghost"
            onClick={() => navigate(`/${orgSlug}/programs`)}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Programs
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Program Header */}
            <Card>
              <CardHeader>
                <div className="flex flex-wrap gap-2 mb-3">
                  {program.season && (
                    <Badge variant="secondary">{program.season}</Badge>
                  )}
                  {program.sport_type && (
                    <Badge variant="outline">{program.sport_type}</Badge>
                  )}
                  {program.active ? (
                    <Badge variant="success">Active</Badge>
                  ) : (
                    <Badge variant="destructive">Inactive</Badge>
                  )}
                </div>
                <CardTitle className="text-3xl">{program.title}</CardTitle>
              </CardHeader>
              <CardContent>
                {program.description && (
                  <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                    {program.description}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Program Details */}
            <Card>
              <CardHeader>
                <CardTitle>Program Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {(program.min_age || program.max_age) && (
                  <div className="flex items-center gap-3">
                    <Users className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Age Range</p>
                      <p className="text-sm text-gray-600">
                        {program.min_age || '?'} - {program.max_age || '?'} years old
                      </p>
                    </div>
                  </div>
                )}

                {(program.start_date || program.end_date) && (
                  <div className="flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Program Duration</p>
                      <p className="text-sm text-gray-600">
                        {program.start_date && formatDate(program.start_date)}
                        {program.start_date && program.end_date && ' - '}
                        {program.end_date && formatDate(program.end_date)}
                      </p>
                    </div>
                  </div>
                )}

                {program.registration_closes && (
                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Registration Deadline</p>
                      <p className="text-sm text-gray-600">
                        {formatDateTime(program.registration_closes)}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <DollarSign className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Price</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(program.price_cents)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Enrollment Card */}
            <Card>
              <CardHeader>
                <CardTitle>Enrollment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {program.capacity && (
                  <>
                    <div>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-gray-600">Spots Filled</span>
                        <span className="font-medium">
                          {meta.total_active} / {program.capacity}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, (meta.total_active / program.capacity) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>

                    {spotsLeft !== undefined && spotsLeft > 0 && (
                      <p className="text-sm text-gray-600">
                        <span className="font-medium text-green-600">{spotsLeft}</span> spots remaining
                      </p>
                    )}

                    {meta.total_waitlist > 0 && (
                      <p className="text-sm text-gray-600">
                        <span className="font-medium text-yellow-600">{meta.total_waitlist}</span> on waitlist
                      </p>
                    )}
                  </>
                )}

                {!program.capacity && (
                  <p className="text-sm text-gray-600">
                    No capacity limit
                  </p>
                )}

                {registrationMessage && (
                  <div className="flex items-start gap-2 p-3 bg-gray-50 rounded-lg">
                    <AlertCircle className="h-4 w-4 text-gray-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-gray-700">
                      {registrationMessage.text}
                    </p>
                  </div>
                )}

                <Button
                  asChild
                  className="w-full"
                  size="lg"
                  disabled={!canRegister || (isFull && !program.waitlist_enabled)}
                >
                  <Link to={`/${orgSlug}/programs/${programId}/register`}>
                    {isFull && program.waitlist_enabled ? 'Join Waitlist' : 'Register Now'}
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Additional Info */}
            {program.waitlist_enabled && (
              <Card>
                <CardContent className="pt-6">
                  <h4 className="font-medium text-sm text-gray-900 mb-2">
                    Waitlist Available
                  </h4>
                  <p className="text-sm text-gray-600">
                    If the program is full, you can join the waitlist. You'll be automatically
                    enrolled if a spot becomes available.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
      </div>
    </PublicLayout>
  )
}
