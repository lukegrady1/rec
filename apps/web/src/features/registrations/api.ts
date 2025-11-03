import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Registration, ApiResponse, PaginationMeta } from '@/lib/types'

export interface RegistrationListResponse {
  data: Array<Registration & {
    program_title: string
    participant_first_name: string
    participant_last_name: string
  }>
  meta: PaginationMeta
}

export interface CreateRegistrationRequest {
  program_id: string
  participant_id: string
  notes?: string
}

export interface CreateRegistrationResponse {
  data: Registration
  message: string
  meta: {
    spots_left?: number
  }
}

// Get registrations list
export function useRegistrations(orgSlug: string, filters?: {
  program_id?: string
  participant_id?: string
  status?: string
}) {
  return useQuery({
    queryKey: ['registrations', orgSlug, filters],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters?.program_id) params.append('program_id', filters.program_id)
      if (filters?.participant_id) params.append('participant_id', filters.participant_id)
      if (filters?.status) params.append('status', filters.status)

      const { data } = await api.get<RegistrationListResponse>(
        `/orgs/${orgSlug}/registrations?${params}&limit=100`
      )
      return data
    },
    enabled: !!orgSlug,
  })
}

// Get single registration
export function useRegistration(orgSlug: string, registrationId: string) {
  return useQuery({
    queryKey: ['registrations', orgSlug, registrationId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Registration>>(
        `/orgs/${orgSlug}/registrations/${registrationId}`
      )
      return data
    },
    enabled: !!orgSlug && !!registrationId,
  })
}

// Create registration
export function useCreateRegistration(orgSlug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (registrationData: CreateRegistrationRequest) => {
      const { data } = await api.post<CreateRegistrationResponse>(
        `/orgs/${orgSlug}/registrations`,
        registrationData
      )
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrations', orgSlug] })
      queryClient.invalidateQueries({ queryKey: ['programs', orgSlug] })
    },
  })
}

// Cancel registration
export function useCancelRegistration(orgSlug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (registrationId: string) => {
      const { data } = await api.delete<ApiResponse<void>>(
        `/orgs/${orgSlug}/registrations/${registrationId}`
      )
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrations', orgSlug] })
      queryClient.invalidateQueries({ queryKey: ['programs', orgSlug] })
    },
  })
}
