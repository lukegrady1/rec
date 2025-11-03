export interface Organization {
  id: string
  name: string
  slug: string
  timezone: string
  logo_url?: string
  primary_color?: string
  created_at: string
  updated_at: string
}

export interface User {
  id: string
  email: string
  first_name?: string
  last_name?: string
  phone?: string
  is_superadmin: boolean
  email_verified: boolean
  created_at: string
  updated_at: string
}

export interface Program {
  id: string
  org_id: string
  title: string
  description?: string
  season?: string
  sport_type?: string
  min_age?: number
  max_age?: number
  capacity?: number
  price_cents: number
  registration_opens?: string
  registration_closes?: string
  start_date?: string
  end_date?: string
  waitlist_enabled: boolean
  active: boolean
  created_at: string
  updated_at: string
}

export interface Participant {
  id: string
  org_id: string
  guardian_user_id?: string
  first_name: string
  last_name: string
  dob?: string
  gender?: string
  medical_notes?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  created_at: string
  updated_at: string
}

export type RegistrationStatus = 'ACTIVE' | 'WAITLIST' | 'CANCELLED' | 'REFUNDED'

export interface Registration {
  id: string
  org_id: string
  program_id: string
  participant_id: string
  status: RegistrationStatus
  registered_at: string
  cancelled_at?: string
  notes?: string
  created_at: string
  updated_at: string
}

export interface Facility {
  id: string
  org_id: string
  name: string
  facility_type?: string
  address?: string
  geo_lat?: number
  geo_lng?: number
  capacity?: number
  amenities?: string[]
  notes?: string
  active: boolean
  created_at: string
  updated_at: string
}

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED'

export interface Booking {
  id: string
  org_id: string
  facility_id: string
  program_id?: string
  title: string
  description?: string
  starts_at: string
  ends_at: string
  status: BookingStatus
  created_by?: string
  created_at: string
  updated_at: string
}

export interface PaginationMeta {
  page: number
  limit: number
  total_items: number
  total_pages: number
}

export interface ApiResponse<T> {
  data: T
  message?: string
  meta?: any
}

export interface ApiError {
  code: string
  message: string
  field_errors?: Record<string, string>
  meta?: Record<string, any>
}
