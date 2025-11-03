import { Link } from 'react-router-dom'
import { Calendar, Users, DollarSign, Clock } from 'lucide-react'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Program } from '@/lib/types'

interface ProgramCardProps {
  program: Program
  orgSlug: string
  enrollmentStats?: {
    total_active: number
    total_waitlist: number
    spots_left?: number
  }
}

export function ProgramCard({ program, orgSlug, enrollmentStats }: ProgramCardProps) {
  const getAvailabilityStatus = () => {
    if (!program.capacity) return null

    if (enrollmentStats) {
      if (enrollmentStats.spots_left === 0 && program.waitlist_enabled) {
        return { label: 'Waitlist', variant: 'warning' as const }
      }
      if (enrollmentStats.spots_left === 0) {
        return { label: 'Full', variant: 'destructive' as const }
      }
      if (enrollmentStats.spots_left && enrollmentStats.spots_left <= 5) {
        return { label: `${enrollmentStats.spots_left} spots left`, variant: 'warning' as const }
      }
    }

    return { label: 'Available', variant: 'success' as const }
  }

  const availabilityStatus = getAvailabilityStatus()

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

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-xl mb-2">{program.title}</CardTitle>
            <div className="flex flex-wrap gap-2 mb-3">
              {program.season && (
                <Badge variant="secondary">{program.season}</Badge>
              )}
              {program.sport_type && (
                <Badge variant="outline">{program.sport_type}</Badge>
              )}
              {availabilityStatus && (
                <Badge variant={availabilityStatus.variant}>
                  {availabilityStatus.label}
                </Badge>
              )}
            </div>
          </div>
        </div>
        {program.description && (
          <p className="text-sm text-gray-600 line-clamp-2">
            {program.description}
          </p>
        )}
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Age Range */}
        {(program.min_age || program.max_age) && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Users className="h-4 w-4" />
            <span>
              Ages {program.min_age || '?'} - {program.max_age || '?'}
            </span>
          </div>
        )}

        {/* Program Dates */}
        {(program.start_date || program.end_date) && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Calendar className="h-4 w-4" />
            <span>
              {program.start_date && formatDate(program.start_date)}
              {program.start_date && program.end_date && ' - '}
              {program.end_date && formatDate(program.end_date)}
            </span>
          </div>
        )}

        {/* Registration Window */}
        {program.registration_closes && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Clock className="h-4 w-4" />
            <span>
              Registration closes {formatDate(program.registration_closes)}
            </span>
          </div>
        )}

        {/* Price */}
        <div className="flex items-center gap-2 text-lg font-semibold text-gray-900">
          <DollarSign className="h-5 w-5" />
          <span>{formatCurrency(program.price_cents)}</span>
        </div>

        {/* Enrollment Stats */}
        {enrollmentStats && program.capacity && (
          <div className="pt-2 border-t">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Enrolled:</span>
              <span className="font-medium">
                {enrollmentStats.total_active} / {program.capacity}
              </span>
            </div>
            {enrollmentStats.total_waitlist > 0 && (
              <div className="flex items-center justify-between text-sm mt-1">
                <span className="text-gray-600">Waitlist:</span>
                <span className="font-medium text-yellow-600">
                  {enrollmentStats.total_waitlist}
                </span>
              </div>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter className="flex gap-2">
        <Button
          asChild
          variant="outline"
          className="flex-1"
        >
          <Link to={`/${orgSlug}/programs/${program.id}`}>
            View Details
          </Link>
        </Button>
        {canRegister && (
          <Button
            asChild
            className="flex-1"
          >
            <Link to={`/${orgSlug}/programs/${program.id}/register`}>
              Register Now
            </Link>
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
