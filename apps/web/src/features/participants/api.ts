import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Participant, ApiResponse, PaginationMeta } from '@/lib/types'

export interface ParticipantListResponse {
  data: Participant[]
  meta: PaginationMeta
}

export interface CreateParticipantRequest {
  first_name: string
  last_name: string
  dob?: string
  gender?: string
  medical_notes?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
}

// Get participants list
export function useParticipants(orgSlug: string) {
  return useQuery({
    queryKey: ['participants', orgSlug],
    queryFn: async () => {
      const { data } = await api.get<ParticipantListResponse>(
        `/orgs/${orgSlug}/participants?limit=100`
      )
      return data
    },
    enabled: !!orgSlug,
  })
}

// Get single participant
export function useParticipant(orgSlug: string, participantId: string) {
  return useQuery({
    queryKey: ['participants', orgSlug, participantId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Participant>>(
        `/orgs/${orgSlug}/participants/${participantId}`
      )
      return data
    },
    enabled: !!orgSlug && !!participantId,
  })
}

// Create participant
export function useCreateParticipant(orgSlug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (participantData: CreateParticipantRequest) => {
      const { data } = await api.post<ApiResponse<Participant>>(
        `/orgs/${orgSlug}/participants`,
        participantData
      )
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['participants', orgSlug] })
    },
  })
}

// Update participant
export function useUpdateParticipant(orgSlug: string, participantId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (participantData: Partial<CreateParticipantRequest>) => {
      const { data } = await api.patch<ApiResponse<Participant>>(
        `/orgs/${orgSlug}/participants/${participantId}`,
        participantData
      )
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['participants', orgSlug] })
      queryClient.invalidateQueries({ queryKey: ['participants', orgSlug, participantId] })
    },
  })
}

// Delete participant
export function useDeleteParticipant(orgSlug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (participantId: string) => {
      const { data } = await api.delete<ApiResponse<void>>(
        `/orgs/${orgSlug}/participants/${participantId}`
      )
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['participants', orgSlug] })
    },
  })
}
