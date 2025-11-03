import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api/v1'

export const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // For refresh token cookies
})

// Request interceptor to add auth token and org header
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // Add org slug header from URL path or default
    // Extract from path like /orgs/demo-org/... or use default
    const pathMatch = config.url?.match(/\/orgs\/([^\/]+)/)
    if (pathMatch && pathMatch[1]) {
      config.headers['X-Org-Slug'] = pathMatch[1]
    } else {
      // Default org for development (should be replaced with context provider)
      config.headers['X-Org-Slug'] = 'demo-org'
    }

    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    // If error is 401 and we haven't tried to refresh yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      // Only try to refresh if we have a token (user was logged in)
      const hasToken = !!localStorage.getItem('access_token')

      if (hasToken) {
        try {
          // Try to refresh the token
          const { data } = await axios.post(
            `${API_BASE}/auth/refresh`,
            {},
            { withCredentials: true }
          )

          // Store new access token
          localStorage.setItem('access_token', data.access_token)

          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${data.access_token}`
          return api(originalRequest)
        } catch (refreshError) {
          // Refresh failed, clear tokens and redirect to login
          localStorage.removeItem('access_token')
          // Only redirect to login if the user was trying to access a protected route
          const isProtectedRoute = originalRequest.url?.includes('/portal') ||
                                  originalRequest.url?.includes('/admin') ||
                                  originalRequest.url?.includes('/me')
          if (isProtectedRoute) {
            window.location.href = '/login'
          }
          return Promise.reject(refreshError)
        }
      } else {
        // No token, just reject (this is expected for public routes that don't require auth)
        return Promise.reject(error)
      }
    }

    return Promise.reject(error)
  }
)

// Helper function for simple fetch with JSON
export async function fetchJSON(url: string, options?: RequestInit) {
  const token = localStorage.getItem('access_token')
  const headers = new Headers(options?.headers)

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }

  return response.json()
}

export default api
