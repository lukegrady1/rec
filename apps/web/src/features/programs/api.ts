import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Program, ApiResponse, PaginationMeta } from '@/lib/types'

export interface ProgramFilters {
  page?: number
  limit?: number
  season?: string
  sport_type?: string
  active?: boolean
}

export interface ProgramListResponse {
  data: Program[]
  meta: PaginationMeta
}

export interface ProgramDetailResponse {
  data: Program
  meta: {
    total_active: number
    total_waitlist: number
    spots_left?: number
  }
}

// Get programs list
export function usePrograms(orgSlug: string, filters?: ProgramFilters) {
  return useQuery({
    queryKey: ['programs', orgSlug, filters],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters?.page) params.append('page', filters.page.toString())
      if (filters?.limit) params.append('limit', filters.limit.toString())
      if (filters?.season) params.append('season', filters.season)
      if (filters?.sport_type) params.append('sport_type', filters.sport_type)
      if (filters?.active !== undefined) params.append('active', filters.active.toString())

      const { data } = await api.get<ProgramListResponse>(
        `/orgs/${orgSlug}/programs?${params}`
      )
      return data
    },
    enabled: !!orgSlug,
  })
}

// Get single program
export function useProgram(orgSlug: string, programId: string) {
  return useQuery({
    queryKey: ['programs', orgSlug, programId],
    queryFn: async () => {
      const { data } = await api.get<ProgramDetailResponse>(
        `/orgs/${orgSlug}/programs/${programId}`
      )
      return data
    },
    enabled: !!orgSlug && !!programId,
  })
}

// Create program
export function useCreateProgram(orgSlug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (programData: Partial<Program>) => {
      console.log('Creating program with data:', programData)
      console.log('Org slug:', orgSlug)
      try {
        const { data } = await api.post<ApiResponse<Program>>(
          `/orgs/${orgSlug}/programs`,
          programData
        )
        console.log('Create program success:', data)
        return data
      } catch (error: any) {
        console.error('Create program failed:', error)
        console.error('Error response:', error.response?.data)
        console.error('Error status:', error.response?.status)
        throw error
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['programs', orgSlug] })
    },
  })
}

// Update program
export function useUpdateProgram(orgSlug: string, programId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (programData: Partial<Program>) => {
      const { data } = await api.patch<ApiResponse<Program>>(
        `/orgs/${orgSlug}/programs/${programId}`,
        programData
      )
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['programs', orgSlug] })
      queryClient.invalidateQueries({ queryKey: ['programs', orgSlug, programId] })
    },
  })
}

// Delete program
export function useDeleteProgram(orgSlug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (programId: string) => {
      const { data } = await api.delete<ApiResponse<void>>(
        `/orgs/${orgSlug}/programs/${programId}`
      )
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['programs', orgSlug] })
    },
  })
}
