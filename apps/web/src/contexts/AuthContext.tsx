import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface User {
  id: string
  email: string
  first_name?: string
  last_name?: string
  is_superadmin: boolean
  memberships: Array<{
    org_id: string
    org_slug: string
    org_name: string
    role: 'ADMIN' | 'STAFF' | 'COACH' | 'PARENT' | 'VIEWER'
  }>
}

interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  isAdmin: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  checkAuth: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const checkAuth = async () => {
    const token = localStorage.getItem('access_token')
    if (!token) {
      setIsLoading(false)
      return
    }

    try {
      const response = await fetch('http://localhost:8080/api/v1/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        // Transform organizations array into memberships format
        const transformedUser = {
          ...data.user,
          memberships: data.organizations?.map((org: any) => ({
            org_id: org.id,
            org_slug: org.slug,
            org_name: org.name,
            role: org.role,
          })) || [],
        }
        setUser(transformedUser)
      } else {
        localStorage.removeItem('access_token')
        setUser(null)
      }
    } catch (error) {
      console.error('Auth check failed:', error)
      localStorage.removeItem('access_token')
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }

  const login = async (email: string, password: string) => {
    const response = await fetch('http://localhost:8080/api/v1/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || 'Login failed')
    }

    const data = await response.json()
    localStorage.setItem('access_token', data.access_token)

    // Fetch full user profile with memberships
    await checkAuth()
  }

  const logout = async () => {
    try {
      await fetch('http://localhost:8080/api/v1/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
    } catch (error) {
      console.error('Logout failed:', error)
    }

    localStorage.removeItem('access_token')
    setUser(null)
  }

  useEffect(() => {
    checkAuth()
  }, [])

  const isAuthenticated = !!user
  const isAdmin = user?.is_superadmin || user?.memberships.some(m => m.role === 'ADMIN' || m.role === 'STAFF') || false

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated,
        isAdmin,
        login,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
