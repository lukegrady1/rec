import { useEffect, useState, useCallback } from 'react'

const API_BASE_URL = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api/v1'

type User = {
  id: string
  email: string
  is_superadmin: boolean
  first_name?: string
  last_name?: string
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Restore session on app load
  const restore = useCallback(async () => {
    try {
      setIsLoading(true)
      const token = localStorage.getItem('access_token')

      if (!token) {
        setUser(null)
        return
      }

      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setUser(data.data || data)
      } else {
        setUser(null)
        // Clear invalid token
        localStorage.removeItem('access_token')
      }
    } catch (error) {
      console.error('Failed to restore session:', error)
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    restore()
  }, [restore])

  const isSignedIn = !!user

  return { user, isSignedIn, isLoading, refresh: restore, setUser }
}
