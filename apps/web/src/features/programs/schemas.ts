import { z } from 'zod'

export const programSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200, 'Title is too long'),
  description: z.string().max(2000, 'Description is too long').optional(),
  season: z.string().max(50).optional(),
  sport_type: z.string().max(50).optional(),
  min_age: z.number().int().min(0).max(120).optional(),
  max_age: z.number().int().min(0).max(120).optional(),
  capacity: z.number().int().min(1).max(1000).optional(),
  price_cents: z.number().int().min(0, 'Price cannot be negative'),
  registration_opens: z.string().optional(),
  registration_closes: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  waitlist_enabled: z.boolean(),
  active: z.boolean(),
}).refine(
  (data) => {
    if (data.min_age && data.max_age) {
      return data.min_age <= data.max_age
    }
    return true
  },
  {
    message: 'Minimum age must be less than or equal to maximum age',
    path: ['min_age'],
  }
).refine(
  (data) => {
    if (data.registration_opens && data.registration_closes) {
      return new Date(data.registration_opens) < new Date(data.registration_closes)
    }
    return true
  },
  {
    message: 'Registration opening must be before closing date',
    path: ['registration_opens'],
  }
).refine(
  (data) => {
    if (data.start_date && data.end_date) {
      return new Date(data.start_date) < new Date(data.end_date)
    }
    return true
  },
  {
    message: 'Start date must be before end date',
    path: ['start_date'],
  }
)

export type ProgramFormData = z.infer<typeof programSchema>
