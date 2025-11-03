import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useCreateParticipant } from '@/features/participants/api'
import { participantSchema, type ParticipantFormData } from './schemas'
import type { Participant } from '@/lib/types'

interface AddParticipantDialogProps {
  open: boolean
  onClose: () => void
  orgSlug: string
  onSuccess: (participant: Participant) => void
}

export function AddParticipantDialog({
  open,
  onClose,
  orgSlug,
  onSuccess,
}: AddParticipantDialogProps) {
  const { mutate: createParticipant, isPending } = useCreateParticipant(orgSlug)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<ParticipantFormData>({
    resolver: zodResolver(participantSchema),
  })

  const gender = watch('gender')

  const onSubmit = (data: ParticipantFormData) => {
    createParticipant(
      {
        first_name: data.first_name,
        last_name: data.last_name,
        dob: data.dob || undefined,
        gender: data.gender || undefined,
        medical_notes: data.medical_notes || undefined,
        emergency_contact_name: data.emergency_contact_name || undefined,
        emergency_contact_phone: data.emergency_contact_phone || undefined,
      },
      {
        onSuccess: (response) => {
          onSuccess(response.data)
          reset()
        },
        onError: (error: any) => {
          alert(error?.response?.data?.message || 'Failed to create participant')
        },
      }
    )
  }

  const handleClose = () => {
    if (!isPending) {
      reset()
      onClose()
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-lg shadow-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto z-50">
          <div className="flex items-center justify-between mb-6">
            <Dialog.Title className="text-2xl font-bold">
              Add Participant
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                className="rounded-full p-1 hover:bg-gray-100 transition-colors"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="first_name">
                  First Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="first_name"
                  {...register('first_name')}
                  placeholder="John"
                />
                {errors.first_name && (
                  <p className="text-sm text-red-600 mt-1">{errors.first_name.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="last_name">
                  Last Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="last_name"
                  {...register('last_name')}
                  placeholder="Doe"
                />
                {errors.last_name && (
                  <p className="text-sm text-red-600 mt-1">{errors.last_name.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="dob">Date of Birth</Label>
                <Input
                  id="dob"
                  type="date"
                  {...register('dob')}
                />
                {errors.dob && (
                  <p className="text-sm text-red-600 mt-1">{errors.dob.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="gender">Gender</Label>
                <Select
                  value={gender}
                  onValueChange={(value) => setValue('gender', value as any)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                    <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
                {errors.gender && (
                  <p className="text-sm text-red-600 mt-1">{errors.gender.message}</p>
                )}
              </div>
            </div>

            {/* Emergency Contact */}
            <div className="border-t pt-4">
              <h3 className="text-lg font-medium mb-4">Emergency Contact</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="emergency_contact_name">Contact Name</Label>
                  <Input
                    id="emergency_contact_name"
                    {...register('emergency_contact_name')}
                    placeholder="Jane Doe"
                  />
                  {errors.emergency_contact_name && (
                    <p className="text-sm text-red-600 mt-1">
                      {errors.emergency_contact_name.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="emergency_contact_phone">Contact Phone</Label>
                  <Input
                    id="emergency_contact_phone"
                    type="tel"
                    {...register('emergency_contact_phone')}
                    placeholder="(555) 123-4567"
                  />
                  {errors.emergency_contact_phone && (
                    <p className="text-sm text-red-600 mt-1">
                      {errors.emergency_contact_phone.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Medical Notes */}
            <div>
              <Label htmlFor="medical_notes">Medical Notes</Label>
              <Textarea
                id="medical_notes"
                {...register('medical_notes')}
                placeholder="Allergies, conditions, medications, etc."
                rows={3}
              />
              <p className="text-xs text-gray-500 mt-1">
                Optional: Any medical information staff should be aware of
              </p>
              {errors.medical_notes && (
                <p className="text-sm text-red-600 mt-1">{errors.medical_notes.message}</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 justify-end pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? 'Adding...' : 'Add Participant'}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
