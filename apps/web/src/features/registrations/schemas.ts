import { z } from 'zod'

export const participantSchema = z.object({
  first_name: z.string().min(2, 'First name must be at least 2 characters').max(50, 'First name is too long'),
  last_name: z.string().min(2, 'Last name must be at least 2 characters').max(50, 'Last name is too long'),
  dob: z.string().optional().refine(
    (date) => {
      if (!date) return true
      const birthDate = new Date(date)
      const today = new Date()
      const age = today.getFullYear() - birthDate.getFullYear()
      return age >= 0 && age <= 120
    },
    { message: 'Please enter a valid date of birth' }
  ),
  gender: z.enum(['Male', 'Female', 'Other', 'Prefer not to say']).optional(),
  medical_notes: z.string().max(500, 'Medical notes are too long').optional(),
  emergency_contact_name: z.string().min(2, 'Emergency contact name is required').max(100, 'Name is too long').optional(),
  emergency_contact_phone: z.string().regex(
    /^\+?[\d\s\-\(\)]+$/,
    'Please enter a valid phone number'
  ).optional(),
})

export type ParticipantFormData = z.infer<typeof participantSchema>

export const registrationNotesSchema = z.object({
  notes: z.string().max(500, 'Notes are too long').optional(),
})

export type RegistrationNotesData = z.infer<typeof registrationNotesSchema>
