import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'

export interface Child {
  id: string
  first_name: string
  last_name: string
  date_of_birth: string
  age: number
}

interface UseFamilyReturn {
  children: Child[]
  activeChildId: string | null
  activeChild: Child | null
  isLoading: boolean
  error: string | null
  setActiveChild: (childId: string | null) => void
  refreshChildren: () => Promise<void>
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'

export function useFamily(orgSlug: string): UseFamilyReturn {
  const [children, setChildren] = useState<Child[]>([])
  const [activeChildId, setActiveChildId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load active child ID from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('activeChildId')
    if (saved) {
      setActiveChildId(saved)
    }
  }, [])

  // Fetch children from API
  const fetchChildren = useCallback(async () => {
    if (!orgSlug) return

    setIsLoading(true)
    setError(null)

    try {
      const token = localStorage.getItem('access_token')
      if (!token) {
        throw new Error('Not authenticated')
      }

      const response = await axios.get(`${API_BASE_URL}/orgs/${orgSlug}/family/children`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const fetchedChildren = response.data.children || []
      setChildren(fetchedChildren)

      // If no active child set but we have children, set the first one
      if (!activeChildId && fetchedChildren.length > 0) {
        const firstChildId = fetchedChildren[0].id
        setActiveChildId(firstChildId)
        localStorage.setItem('activeChildId', firstChildId)
      }
    } catch (err: any) {
      console.error('Failed to fetch children:', err)
      setError(err.response?.data?.message || 'Failed to load children')
    } finally {
      setIsLoading(false)
    }
  }, [orgSlug, activeChildId])

  // Fetch children on mount and when orgSlug changes
  useEffect(() => {
    fetchChildren()
  }, [fetchChildren])

  // Set active child and persist to localStorage
  const setActiveChild = useCallback((childId: string | null) => {
    setActiveChildId(childId)
    if (childId) {
      localStorage.setItem('activeChildId', childId)
    } else {
      localStorage.removeItem('activeChildId')
    }
  }, [])

  // Find the active child object
  const activeChild = children.find((c) => c.id === activeChildId) || null

  return {
    children,
    activeChildId,
    activeChild,
    isLoading,
    error,
    setActiveChild,
    refreshChildren: fetchChildren,
  }
}
