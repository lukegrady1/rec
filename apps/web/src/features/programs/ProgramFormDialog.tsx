import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useCreateProgram, useUpdateProgram } from './api'
import { programSchema, type ProgramFormData } from './schemas'
import type { Program } from '@/lib/types'

interface ProgramFormDialogProps {
  open: boolean
  onClose: () => void
  orgSlug: string
  program?: Program
  onSuccess?: () => void
}

export function ProgramFormDialog({
  open,
  onClose,
  orgSlug,
  program,
  onSuccess,
}: ProgramFormDialogProps) {
  const isEditing = !!program
  const { mutate: createProgram, isPending: isCreating } = useCreateProgram(orgSlug)
  const { mutate: updateProgram, isPending: isUpdating } = useUpdateProgram(orgSlug, program?.id || '')

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<ProgramFormData>({
    resolver: zodResolver(programSchema),
    defaultValues: {
      waitlist_enabled: true,
      active: true,
      price_cents: 0,
    },
  })

  const waitlistEnabled = watch('waitlist_enabled')
  const activeStatus = watch('active')

  useEffect(() => {
    if (program) {
      reset({
        title: program.title,
        description: program.description || '',
        season: program.season || '',
        sport_type: program.sport_type || '',
        min_age: program.min_age || undefined,
        max_age: program.max_age || undefined,
        capacity: program.capacity || undefined,
        price_cents: program.price_cents,
        registration_opens: program.registration_opens?.split('T')[0] || '',
        registration_closes: program.registration_closes?.split('T')[0] || '',
        start_date: program.start_date?.split('T')[0] || '',
        end_date: program.end_date?.split('T')[0] || '',
        waitlist_enabled: program.waitlist_enabled,
        active: program.active,
      })
    }
  }, [program, reset])

  const onSubmit = (data: ProgramFormData) => {
    const payload = {
      ...data,
      min_age: (data.min_age && !isNaN(data.min_age)) ? data.min_age : undefined,
      max_age: (data.max_age && !isNaN(data.max_age)) ? data.max_age : undefined,
      capacity: (data.capacity && !isNaN(data.capacity)) ? data.capacity : undefined,
      description: data.description && data.description.trim() ? data.description.trim() : undefined,
      season: data.season && data.season.trim() ? data.season.trim() : undefined,
      sport_type: data.sport_type && data.sport_type.trim() ? data.sport_type.trim() : undefined,
      registration_opens: data.registration_opens ? `${data.registration_opens}T00:00:00Z` : undefined,
      registration_closes: data.registration_closes ? `${data.registration_closes}T23:59:59Z` : undefined,
      start_date: data.start_date ? `${data.start_date}T00:00:00Z` : undefined,
      end_date: data.end_date ? `${data.end_date}T23:59:59Z` : undefined,
    }

    if (isEditing) {
      updateProgram(payload, {
        onSuccess: () => {
          onClose()
          onSuccess?.()
          reset()
        },
        onError: (error: any) => {
          alert(error?.response?.data?.message || 'Failed to update program')
        },
      })
    } else {
      createProgram(payload, {
        onSuccess: () => {
          onClose()
          onSuccess?.()
          reset()
        },
        onError: (error: any) => {
          alert(error?.response?.data?.message || 'Failed to create program')
        },
      })
    }
  }

  const handleClose = () => {
    if (!isCreating && !isUpdating) {
      reset()
      onClose()
    }
  }

  const isPending = isCreating || isUpdating

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Program' : 'Create New Program'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Info */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">
                Program Title <span className="text-red-500">*</span>
              </Label>
              <Input id="title" {...register('title')} placeholder="U10 Soccer - Fall 2025" />
              {errors.title && <p className="text-sm text-red-600 mt-1">{errors.title.message}</p>}
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                {...register('description')}
                placeholder="Program description, schedule, what to bring, etc."
                rows={4}
              />
              {errors.description && <p className="text-sm text-red-600 mt-1">{errors.description.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="season">Season</Label>
                <Input id="season" {...register('season')} placeholder="Fall 2025" />
                {errors.season && <p className="text-sm text-red-600 mt-1">{errors.season.message}</p>}
              </div>

              <div>
                <Label htmlFor="sport_type">Sport Type</Label>
                <Input id="sport_type" {...register('sport_type')} placeholder="Soccer" />
                {errors.sport_type && <p className="text-sm text-red-600 mt-1">{errors.sport_type.message}</p>}
              </div>
            </div>
          </div>

          {/* Age & Capacity */}
          <div className="border-t pt-4">
            <h3 className="text-lg font-medium mb-4">Eligibility & Capacity</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="min_age">Min Age</Label>
                <Input
                  id="min_age"
                  type="number"
                  {...register('min_age', { valueAsNumber: true })}
                  placeholder="8"
                />
                {errors.min_age && <p className="text-sm text-red-600 mt-1">{errors.min_age.message}</p>}
              </div>

              <div>
                <Label htmlFor="max_age">Max Age</Label>
                <Input
                  id="max_age"
                  type="number"
                  {...register('max_age', { valueAsNumber: true })}
                  placeholder="12"
                />
                {errors.max_age && <p className="text-sm text-red-600 mt-1">{errors.max_age.message}</p>}
              </div>

              <div>
                <Label htmlFor="capacity">Capacity</Label>
                <Input
                  id="capacity"
                  type="number"
                  {...register('capacity', { valueAsNumber: true })}
                  placeholder="20"
                />
                {errors.capacity && <p className="text-sm text-red-600 mt-1">{errors.capacity.message}</p>}
              </div>
            </div>
          </div>

          {/* Pricing */}
          <div className="border-t pt-4">
            <h3 className="text-lg font-medium mb-4">Pricing</h3>
            <div>
              <Label htmlFor="price_cents">
                Price (in cents) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="price_cents"
                type="number"
                {...register('price_cents', { valueAsNumber: true })}
                placeholder="5000 = $50.00"
              />
              <p className="text-xs text-gray-500 mt-1">Enter price in cents (e.g., 5000 for $50.00)</p>
              {errors.price_cents && <p className="text-sm text-red-600 mt-1">{errors.price_cents.message}</p>}
            </div>
          </div>

          {/* Dates */}
          <div className="border-t pt-4">
            <h3 className="text-lg font-medium mb-4">Important Dates</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="registration_opens">Registration Opens</Label>
                <Input id="registration_opens" type="date" {...register('registration_opens')} />
                {errors.registration_opens && (
                  <p className="text-sm text-red-600 mt-1">{errors.registration_opens.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="registration_closes">Registration Closes</Label>
                <Input id="registration_closes" type="date" {...register('registration_closes')} />
                {errors.registration_closes && (
                  <p className="text-sm text-red-600 mt-1">{errors.registration_closes.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="start_date">Program Start Date</Label>
                <Input id="start_date" type="date" {...register('start_date')} />
                {errors.start_date && <p className="text-sm text-red-600 mt-1">{errors.start_date.message}</p>}
              </div>

              <div>
                <Label htmlFor="end_date">Program End Date</Label>
                <Input id="end_date" type="date" {...register('end_date')} />
                {errors.end_date && <p className="text-sm text-red-600 mt-1">{errors.end_date.message}</p>}
              </div>
            </div>
          </div>

          {/* Settings */}
          <div className="border-t pt-4">
            <h3 className="text-lg font-medium mb-4">Settings</h3>
            <div className="space-y-3">
              <div className="flex items-center">
                <input
                  id="waitlist_enabled"
                  type="checkbox"
                  {...register('waitlist_enabled')}
                  className="h-4 w-4 text-blue-600 rounded"
                />
                <Label htmlFor="waitlist_enabled" className="ml-2 cursor-pointer">
                  Enable Waitlist (Allow registrations when full)
                </Label>
              </div>

              <div className="flex items-center">
                <input
                  id="active"
                  type="checkbox"
                  {...register('active')}
                  className="h-4 w-4 text-blue-600 rounded"
                />
                <Label htmlFor="active" className="ml-2 cursor-pointer">
                  Active (Program is accepting registrations)
                </Label>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving...' : isEditing ? 'Update Program' : 'Create Program'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
